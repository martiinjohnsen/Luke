-- Spill på tid kan ikke nullstilles ved å lukke og åpne luka: luke_entry_state
-- forteller når memory/puslespill ble startet (og tjenerens klokke), så appen
-- fortsetter der klokka står.
begin;

create or replace function public.luke_entry_state(p_calendar_id text,p_day integer,p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'entries',coalesce((select jsonb_object_agg(e.block,jsonb_build_object('value',e.value,'seconds',e.seconds,'rank',e.rank,
      'points',public.luke_entry_points(public.luke_door_at(c.document,e.day),e)))
      from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day),'{}'),
    'numbers',case when exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='number')
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'number' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='number' group by 1) t) else null end,
    -- Påbegynte spill (memory/puslespill): klokka fortsetter selv om luka lukkes og åpnes igjen.
    'started',coalesce((select jsonb_object_agg(substr(s.grp,6),s.started_at) from public.luke_timed_starts s
      where s.calendar_id=p_calendar_id and s.user_id=p_user and s.day=p_day and s.grp like 'game:%'),'{}'),
    'now',clock_timestamp())
  from public.luke_calendars c where c.id=p_calendar_id
$$;

revoke all on function public.luke_entry_state(text,integer,uuid) from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
