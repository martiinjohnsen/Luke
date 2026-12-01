-- Lagkamp: lagene trekkes når dagen starter (kl. 00.00) og endres ikke etterpå.
-- Før: alle deltakerne ble stokket på nytt ved hvert kall, så en ny deltaker flyttet andre til et annet lag.
-- Nå: de som var med da dagen startet, stokkes som før (fast rekkefølge per dag); de som kommer til senere,
-- legges etter tur på laget med færrest (fortsetter rundgangen i den rekkefølgen de ble med).
-- 1. desember 2026 var allerede i gang: der gjelder alle som var med da dette ble innført (16.16 UTC),
-- så dagens lag er uendret.
begin;

create or replace function public.luke_team_order(p_calendar_id text,p_day integer)
returns table(user_id uuid,rn bigint)
language sql stable security definer set search_path='' as $$
  with cut as (
    select greatest(make_timestamptz((c.document->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo'),'2026-12-01 16:16:00+00'::timestamptz) at
    from public.luke_calendars c where c.id=p_calendar_id
  )
  select m.user_id,row_number() over(order by m.joined_at>=cut.at,
      case when m.joined_at<cut.at then md5(p_calendar_id||':'||p_day||':team:'||m.user_id) end,m.joined_at,m.user_id)
  from public.luke_members m cross join cut
  where m.calendar_id=p_calendar_id
    and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
$$;
revoke all on function public.luke_team_order(text,integer) from public,anon,authenticated;

create or replace function public.luke_scores(p_calendar_id text,p_day integer default null)
returns table(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean)
language sql stable security definer set search_path='' as $$
with cal as (
  select c.id,c.document doc,public.luke_available_day((c.document->>'year')::integer) lim from public.luke_calendars c where c.id=p_calendar_id
), people as (
  select m.user_id from public.luke_members m where m.calendar_id=p_calendar_id
    and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
), members as (select count(*)::integer n from people
), doors as (
  select (d->>'day')::integer as day,d,cal.doc from cal cross join jsonb_array_elements(cal.doc->'doors') d
  where (d->>'day')::integer between 1 and cal.lim and (p_day is null or (d->>'day')::integer=p_day)
), rows as (select * from public.luke_score_rows(p_calendar_id,p_day)
), base as (select * from rows
), team_doors as (
  -- Lagkamp: lagene trekkes på nytt hver dag; laget med flest poeng til sammen når dagen er over, får premien.
  select doors.day,case when doors.d->'teams'->>'count'='4' then 4 else 2 end k,doors.d->'teams'->'prizes' prizes,
    -- Premien deles ut når alle er ferdige med dagens konkurranser, ellers når dagen er over.
    now()>=make_timestamptz(((select doc from cal)->>'year')::integer,12,doors.day,0,0,0,'Europe/Oslo')+interval '1 day'
      or (exists(select 1 from base b where b.day=doors.day) and not exists(select 1 from base b where b.day=doors.day and (not b.done or b.provisional))) ended
  from doors where jsonb_typeof(doors.d->'teams')='object'
), team_members as (
  select t.day,t.k,t.prizes,t.ended,o.user_id,(o.rn-1)%t.k team
  from team_doors t cross join lateral public.luke_team_order(p_calendar_id,t.day) o
), member_days as (
  -- Har personen gjort alle dagens konkurranser før dagen var over? Ellers teller personen som lagets snitt (bare for laget).
  select b.user_id,b.day,bool_and(b.counts) complete,sum(b.points) points from rows b group by b.user_id,b.day
), team_sums as (
  select m.day,m.team,count(*) n,count(*) filter(where d.complete) n_done,coalesce(sum(d.points) filter(where d.complete),0) points
  from team_members m left join member_days d on d.user_id=m.user_id and d.day=m.day group by m.day,m.team
), team_totals as (
  -- Laget får snittet av dem som har gjort alt, ganget med det største laget: de som mangler (og medhjelpere ved ujevne lag) teller som snittet.
  select t.day,t.team,case when t.n_done>0 then t.points::numeric/t.n_done*max(t.n) over(partition by t.day) else 0 end total from team_sums t
), team_places as (
  select t.day,t.team,(rank() over(partition by t.day order by round(t.total,4) desc)-1)::integer place from team_totals t
)
select r.user_id,r.day,r.block,r.points,r.done,r.failed,r.seconds,r.provisional from rows r
union all
select m.user_id,m.day,'teams'::text,
  -- Premien går bare til dem som gjorde dagens konkurranser i tide (den som telte som snittet, får den ikke).
  case when m.ended and coalesce(md.complete,false) and m.prizes->>tp.place ~ '^[0-9]{1,3}$' then least(100,(m.prizes->>tp.place)::integer) else 0 end,
  m.ended,false,null::numeric,not m.ended
from team_members m join team_places tp on tp.day=m.day and tp.team=m.team
left join member_days md on md.user_id=m.user_id and md.day=m.day
$$;

create or replace function public.get_luke_teams(p_calendar_id text,p_day integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; d jsonb; k integer; own boolean;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c.document->>'year')::integer) then return null; end if;
  d:=public.luke_door_at(c.document,p_day);
  if jsonb_typeof(d->'teams')<>'object' then return null; end if;
  k:=case when d->'teams'->>'count'='4' then 4 else 2 end;
  return jsonb_build_object('count',k,'prizes',coalesce(d->'teams'->'prizes','[20,0]'::jsonb),
    'ended',now()>=make_timestamptz((c.document->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day',
    'members',coalesce((select jsonb_agg(jsonb_build_object(
      'id',case when own then t.user_id::text else md5(p_calendar_id||':'||t.user_id::text) end,'team',t.team,
      'points',coalesce(x.points,0),
      -- Har personen gjort alle dagens konkurranser før dagen var over? Ellers teller personen som lagets snitt.
      'done',coalesce(x.complete,false),
      -- Har gjort minst én av dagens konkurranser (medhjelperens snitt tar bare med dem).
      'played',coalesce(x.played,false)))
      from (select o.user_id,(o.rn-1)%k team from public.luke_team_order(p_calendar_id,p_day) o) t
      left join (select r.user_id,sum(r.points) points,bool_and(r.counts) complete,bool_or(r.counts) played from public.luke_score_rows(p_calendar_id,p_day) r group by r.user_id) x
        on x.user_id=t.user_id),'[]'::jsonb));
end $$;

grant execute on function public.get_luke_teams(text,integer) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
