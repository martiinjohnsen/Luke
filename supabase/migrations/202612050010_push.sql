-- Push-varsler fra nettsiden: hver enhet som har sagt ja til varsler, lagrer abonnementet sitt (endepunkt og nøkler).
-- Eieren (eller en samarbeidspartner) kan sende en påminnelse til deltakere i kalenderen; hver deltaker får høyst
-- én påminnelse per kalender hver andre time. Abonnementene kan bare leses av eieren for sine egne deltakere,
-- og varslene kan bare sendes med appens nøkkel (tjeneren).
begin;

create table if not exists public.luke_push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (length(p256dh) between 40 and 200),
  auth text not null check (length(auth) between 10 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists luke_push_subscriptions_user on public.luke_push_subscriptions(user_id);
alter table public.luke_push_subscriptions enable row level security;
revoke all on public.luke_push_subscriptions from public,anon,authenticated;

create table if not exists public.luke_push_reminders (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (calendar_id, user_id)
);
alter table public.luke_push_reminders enable row level security;
revoke all on public.luke_push_reminders from public,anon,authenticated;

-- Lagre (eller flytte) abonnementet til denne enheten.
create or replace function public.save_luke_push(p_endpoint text,p_p256dh text,p_auth text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  if coalesce(p_endpoint,'') !~ '^https://' or length(p_endpoint)>1000 or coalesce(length(p_p256dh),0) not between 40 and 200
    or coalesce(length(p_auth),0) not between 10 and 100 then raise exception 'Ugyldig varselabonnement.'; end if;
  insert into public.luke_push_subscriptions(endpoint,user_id,p256dh,auth) values(p_endpoint,uid,p_p256dh,p_auth)
    on conflict(endpoint) do update set user_id=uid,p256dh=excluded.p256dh,auth=excluded.auth,updated_at=now();
  -- Høyst 10 enheter per konto: de eldste fjernes.
  delete from public.luke_push_subscriptions where user_id=uid and endpoint in (
    select endpoint from public.luke_push_subscriptions where user_id=uid order by updated_at desc offset 10);
end $$;

create or replace function public.delete_luke_push(p_endpoint text) returns void
language sql security definer set search_path='' as $$
  delete from public.luke_push_subscriptions where endpoint=p_endpoint and user_id=auth.uid();
$$;

-- Påminnelse: abonnementene til deltakerne (bare medlemmer av kalenderen) som ikke har fått påminnelse de siste to timene.
-- «waiting»: personer som nylig fikk en påminnelse. «missing»: personer uten varsler på.
create or replace function public.luke_push_targets(p_calendar_id text,p_user_ids uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); targets jsonb; waiting integer; missing integer; ids uuid[];
begin
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan sende påminnelser.' using errcode='42501'; end if;
  select array_agg(distinct m.user_id) into ids from public.luke_members m
    where m.calendar_id=p_calendar_id and m.user_id=any(coalesce(p_user_ids,'{}')) and m.user_id<>uid and cardinality(coalesce(p_user_ids,'{}'))<=500;
  ids:=coalesce(ids,'{}');
  select count(*) into waiting from public.luke_push_reminders r where r.calendar_id=p_calendar_id and r.user_id=any(ids) and r.sent_at>now()-interval '2 hours';
  select count(*) into missing from unnest(ids) i where not exists(select 1 from public.luke_push_subscriptions s where s.user_id=i);
  with ready as (
    select i user_id from unnest(ids) i
    where exists(select 1 from public.luke_push_subscriptions s where s.user_id=i)
      and not exists(select 1 from public.luke_push_reminders r where r.calendar_id=p_calendar_id and r.user_id=i and r.sent_at>now()-interval '2 hours')
  ), marked as (
    insert into public.luke_push_reminders(calendar_id,user_id,sent_at) select p_calendar_id,user_id,now() from ready
      on conflict(calendar_id,user_id) do update set sent_at=now() returning user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('userId',s.user_id,'endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth)),'[]') into targets
    from public.luke_push_subscriptions s join marked k on k.user_id=s.user_id;
  return jsonb_build_object('targets',targets,'waiting',waiting,'missing',missing);
end $$;

-- Abonnementer som push-tjenesten sier er borte (404/410), fjernes. Bare for medlemmer i kalenderen eieren sendte til.
create or replace function public.luke_push_gone(p_calendar_id text,p_endpoints text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.luke_can_edit(p_calendar_id) then return; end if;
  delete from public.luke_push_subscriptions s where s.endpoint=any(coalesce(p_endpoints,'{}'))
    and exists(select 1 from public.luke_members m where m.calendar_id=p_calendar_id and m.user_id=s.user_id);
end $$;

revoke all on function public.save_luke_push(text,text,text),public.delete_luke_push(text),public.luke_push_targets(text,uuid[]),public.luke_push_gone(text,text[]) from public,anon,authenticated;
grant execute on function public.save_luke_push(text,text,text),public.delete_luke_push(text),public.luke_push_targets(text,uuid[]),public.luke_push_gone(text,text[]) to authenticated;
notify pgrst,'reload schema';
commit;
