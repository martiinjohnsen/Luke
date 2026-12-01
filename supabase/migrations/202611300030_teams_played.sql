-- Dagens lag: get_luke_teams gir «played» per medlem (har gjort minst én av dagens konkurranser), så medhjelperens snitt
-- bare tar med dem som har spilt.
begin;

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
      from (select p.user_id,((row_number() over(order by md5(p_calendar_id||':'||p_day||':team:'||p.user_id)))-1)%k team
        from public.luke_members p where p.calendar_id=p_calendar_id
          and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=p.user_id)) t
      left join (select r.user_id,sum(r.points) points,bool_and(r.counts) complete,bool_or(r.counts) played from public.luke_score_rows(p_calendar_id,p_day) r group by r.user_id) x
        on x.user_id=t.user_id),'[]'::jsonb));
end $$;

grant execute on function public.get_luke_teams(text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
