begin;

-- A small allowlist for future account-specific admin features. Only the
-- service role can inspect it; the user's ordinary calendar permissions stay intact.
create table if not exists public.luke_admin_accounts (
  email text primary key,
  created_at timestamptz not null default now()
);
insert into public.luke_admin_accounts(email) values('martin.johnsen@outlook.com') on conflict do nothing;
alter table public.luke_admin_accounts enable row level security;
revoke all on public.luke_admin_accounts from public,anon,authenticated;
grant select on public.luke_admin_accounts to service_role;
create or replace function public.luke_is_admin(p_user_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.users u join public.luke_admin_accounts a on a.email=lower(trim(u.email))
    where u.id=p_user_id and u.email_confirmed_at is not null);
$$;
revoke all on function public.luke_is_admin(uuid) from public,anon,authenticated;
grant execute on function public.luke_is_admin(uuid) to service_role;

-- Preserve existing entitlements while distinguishing the one-time and admin codes.
alter table public.luke_share_orders drop constraint if exists luke_share_orders_discount_valid;
alter table public.luke_share_orders add constraint luke_share_orders_discount_valid check (
  (discount_amount = 0 and promotion_code is null)
  or (discount_amount = amount and promotion_code in ('free-share-v1','free-share-once-v2','free-share-admin-v2')
    and status = 'paid' and stripe_session_id is null and stripe_payment_intent is null)
);

-- A free unused entitlement must not prevent its owner from choosing a paid checkout.
create or replace function public.begin_luke_share_order(p_calendar_id text,p_kind text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Bare avsender kan kjøpe deling.' using errcode='42501'; end if;
  if p_kind is null or p_kind not in ('person','group') then raise exception 'Velg enkeltperson eller gruppe.'; end if;
  select * into o from public.luke_share_orders where calendar_id=p_calendar_id and owner_id=uid and kind=p_kind
    and livemode=(select b.livemode from public.luke_billing_config b where singleton)
    and promotion_code is null and (status='pending' or (status='paid' and emails is null))
    order by (status='paid') desc,created_at limit 1;
  if not found then
    insert into public.luke_share_orders(owner_id,calendar_id,kind,amount,livemode)
      values(uid,p_calendar_id,p_kind,case when p_kind='person' then 1900 else 2900 end,
        (select b.livemode from public.luke_billing_config b where singleton)) returning * into o;
  end if;
  return public.luke_share_order_json(o);
end $$;

-- Lock the account before checking history, so parallel requests cannot use the
-- one-time code on different calendars at the same time.
create or replace function public.redeem_luke_free_share(p_owner_id uuid,p_calendar_id text,p_kind text,p_code_type text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o public.luke_share_orders; promo text;
begin
  if p_owner_id is null or p_kind not in ('person','group') or p_code_type not in ('once','admin') then
    raise exception 'Ugyldig deling.'; end if;
  perform 1 from auth.users where id=p_owner_id for update;
  if not found then raise exception 'Kontoen finnes ikke.'; end if;
  if p_code_type='admin' and not public.luke_is_admin(p_owner_id) then
    raise exception 'Denne rabattkoden er bare for administratorkontoen.' using errcode='42501'; end if;
  if p_code_type='once' and exists (
    select 1 from public.luke_share_orders where owner_id=p_owner_id
      and promotion_code in ('free-share-v1','free-share-once-v2')
  ) then raise exception 'Denne rabattkoden er allerede brukt på kontoen din.' using errcode='P0001'; end if;
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=p_owner_id for update;
  if not found then raise exception 'Bare avsender kan dele kalenderen.' using errcode='42501'; end if;
  promo:=case when p_code_type='admin' then 'free-share-admin-v2' else 'free-share-once-v2' end;
  select * into o from public.luke_share_orders
    where owner_id=p_owner_id and calendar_id=p_calendar_id and kind=p_kind
      and promotion_code=promo and status='paid' and emails is null
      and livemode=(select livemode from public.luke_billing_config where singleton)
    order by created_at limit 1;
  if not found then
    insert into public.luke_share_orders(owner_id,calendar_id,kind,amount,discount_amount,promotion_code,
      status,livemode,paid_at)
    values(p_owner_id,p_calendar_id,p_kind,case when p_kind='person' then 1900 else 2900 end,
      case when p_kind='person' then 1900 else 2900 end,promo,'paid',
      (select livemode from public.luke_billing_config where singleton),now()) returning * into o;
  end if;
  return public.luke_share_order_json(o);
end $$;
revoke all on function public.redeem_luke_free_share(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.redeem_luke_free_share(uuid,text,text,text) to service_role;
drop function if exists public.redeem_luke_free_share(uuid,text,text);

-- Owner-only answers for per-day inspection. Recipients continue to receive
-- scores and anonymous positions, never another person's individual answers.
create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; m record;
  people jsonb:='[]'; days jsonb; total integer; answered integer; correct integer; unlocked integer;
  lim integer; own boolean; opened jsonb; answers jsonb;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  lim:=public.luke_available_day((c.document->>'year')::integer);
  for m in select membership.user_id,membership.joined_at,u.email,
    exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=membership.user_id) as collaborator,
    left(coalesce(nullif(trim(p.name),''),nullif(trim(u.raw_user_meta_data->>'name'),''),'Mottaker'),60) as name
    from public.luke_members membership join auth.users u on u.id=membership.user_id
    left join public.luke_profiles p on p.user_id=membership.user_id
    where membership.calendar_id=p_calendar_id
    order by membership.joined_at,membership.user_id loop
    with questions as materialized (
      select (d->>'day')::integer as day,public.luke_question_key((d->>'day')::integer,n::integer-1,q) as key
      from jsonb_array_elements(c.document->'doors') d
      cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n)
    ), per_day as (
      select q.day,count(*)::integer as total,count(a.question_key)::integer as answered,
        count(*) filter(where coalesce((a.result->>'correct')::boolean,false))::integer as correct
      from questions q left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id
        and a.question_key=q.key and q.day<=lim group by q.day
    ) select coalesce(sum(p.total),0),coalesce(sum(p.answered),0),coalesce(sum(p.correct),0),
      coalesce(sum(p.total) filter(where p.day<=lim),0),
      case when own then coalesce(jsonb_agg(jsonb_build_object('day',p.day,'total',p.total,'answered',p.answered,'correct',p.correct,'locked',p.day>lim) order by p.day),'[]') else '[]'::jsonb end
      into total,answered,correct,unlocked,days from per_day p;
    select coalesce(to_jsonb(p.opened),'[]') into opened from public.luke_progress p where p.calendar_id=p_calendar_id and p.user_id=m.user_id;
    opened:=coalesce(opened,'[]');
    if c.owner_id=uid then
      select coalesce(jsonb_object_agg(a.question_key,a.response||jsonb_build_object('result',a.result)),'{}') into answers
        from public.luke_answers a where a.calendar_id=p_calendar_id and a.user_id=m.user_id;
    end if;
    people:=people||jsonb_build_array(jsonb_build_object(
      'id',case when own then m.user_id::text else md5(p_calendar_id||':'||m.user_id::text) end,
      'name',m.name,'self',m.user_id=uid,'joinedAt',m.joined_at,'openedCount',jsonb_array_length(opened),
      'opened',case when own then opened else '[]'::jsonb end,
      'summary',jsonb_build_object('total',total,'answered',answered,'correct',correct,'unlocked',unlocked,'days',days)) ||
      case when own then jsonb_build_object('email',m.email,'role',case when m.collaborator then 'collaborator' else 'recipient' end) else '{}'::jsonb end ||
      case when c.owner_id=uid then jsonb_build_object('answers',answers) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('owner',own,'available',lim,'participants',people);
end $$;

commit;
