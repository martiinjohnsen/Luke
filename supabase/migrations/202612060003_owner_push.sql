-- Varsel til eieren når en deltaker sender en hilsen eller sender inn utfordringen (samme ting som vises som nytt i appen).
-- Tjeneren (appens nøkkel) kaller funksjonen etter at deltakeren har lagret; den sjekker at innsendingen faktisk er ny,
-- gir høyst ett varsel per person, luke og type hvert 10. minutt, og teller hvor mye nytt eieren har (tallet på appikonet).
begin;

create table if not exists public.luke_owner_pushes (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('greeting','challenge')),
  day integer not null check (day between 1 and 24),
  sent_at timestamptz not null default now(),
  primary key (calendar_id, user_id, kind, day)
);
alter table public.luke_owner_pushes enable row level security;
revoke all on public.luke_owner_pushes from public,anon,authenticated;

-- Alt nytt eieren ikke har sett: uleste hilsener og usette innsendinger til utfordringen (som i appen).
create or replace function public.luke_owner_unseen(p_owner uuid) returns integer
language sql stable security definer set search_path='' as $$
  select (select count(*) from public.luke_greetings g join public.luke_calendars c on c.id=g.calendar_id and c.owner_id=p_owner
            where g.owner_id=p_owner and g.revision>g.seen_revision)::integer
       + (select count(*) from public.luke_entries e join public.luke_calendars c on c.id=e.calendar_id and c.owner_id=p_owner
            where e.block='challenge' and not e.owner_seen and e.rank is null and e.score is null
              and exists(select 1 from public.luke_members m where m.calendar_id=e.calendar_id and m.user_id=e.user_id)
              and not exists(select 1 from public.luke_collaborators x where x.calendar_id=e.calendar_id and x.user_id=e.user_id))::integer
$$;

create or replace function public.luke_owner_push_targets(p_user_id uuid,p_calendar_id text,p_kind text,p_day integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner uuid; title text; fresh boolean; who text; targets jsonb;
begin
  if p_user_id is null or p_kind not in ('greeting','challenge') or p_day is null or p_day not between 1 and 24 then return null; end if;
  select c.owner_id, coalesce(nullif(c.document->>'title',''),'Julekalenderen') into owner, title from public.luke_calendars c where c.id=p_calendar_id;
  if owner is null or owner=p_user_id then return null; end if;
  if not exists(select 1 from public.luke_members m where m.calendar_id=p_calendar_id and m.user_id=p_user_id) then return null; end if;
  if p_kind='greeting' then
    fresh:=exists(select 1 from public.luke_greetings g where g.calendar_id=p_calendar_id and g.user_id=p_user_id and g.day=p_day
      and g.revision>g.seen_revision and g.updated_at>now()-interval '10 minutes');
  else
    fresh:=exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user_id and e.day=p_day
      and e.block='challenge' and not e.owner_seen and e.updated_at>now()-interval '10 minutes');
  end if;
  if not fresh then return null; end if;
  insert into public.luke_owner_pushes as p(calendar_id,user_id,kind,day,sent_at) values(p_calendar_id,p_user_id,p_kind,p_day,now())
    on conflict(calendar_id,user_id,kind,day) do update set sent_at=now() where p.sent_at<now()-interval '10 minutes';
  if not found then return null; end if;
  select coalesce(nullif(p.name,''),nullif(u.raw_user_meta_data->>'name',''),'En venn') into who
    from auth.users u left join public.luke_profiles p on p.user_id=u.id where u.id=p_user_id;
  select coalesce(jsonb_agg(jsonb_build_object('userId',s.user_id,'endpoint',s.endpoint,'p256dh',s.p256dh,'auth',s.auth)),'[]') into targets
    from public.luke_push_subscriptions s where s.user_id=owner;
  return jsonb_build_object('targets',targets,'name',coalesce(who,'En venn'),'title',title,'badge',public.luke_owner_unseen(owner));
end $$;

-- Endepunkter push-tjenesten sier er borte (404/410).
create or replace function public.luke_push_drop(p_endpoints text[]) returns void
language sql security definer set search_path='' as $$
  delete from public.luke_push_subscriptions where endpoint=any(coalesce(p_endpoints,'{}'));
$$;

-- Appen setter tallet på appikonet selv (samme telling som varslene).
create or replace function public.get_luke_owner_unseen() returns integer
language sql stable security definer set search_path='' as $$ select public.luke_owner_unseen(public.luke_require_user()) $$;

revoke all on function public.luke_owner_unseen(uuid),public.luke_owner_push_targets(uuid,text,text,integer),public.luke_push_drop(text[]),public.get_luke_owner_unseen() from public,anon,authenticated;
grant execute on function public.luke_owner_push_targets(uuid,text,text,integer),public.luke_push_drop(text[]) to service_role;
grant execute on function public.get_luke_owner_unseen() to authenticated;
notify pgrst,'reload schema';
commit;
