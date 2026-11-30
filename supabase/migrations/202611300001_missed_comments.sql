-- Kommentaren til besvarelsen skal vises også når tiden gikk ut før man svarte.
-- Gir kommentarene for spørsmålene i en tidsquiz/setningsgåte når egen tid er ute.
begin;

create or replace function public.get_luke_missed_comments(p_calendar_id text,p_day integer,p_group text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz; seconds integer; out jsonb;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  select value into d from jsonb_array_elements(c->'doors') where (value->>'day')::integer=p_day;
  select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp=p_group;
  select max((q->>'timeLimit')::integer) into seconds from jsonb_array_elements(public.luke_questions(d,c)) q
    where q->>'timeLimit' ~ '^[0-9]{1,4}$' and coalesce(q->>'timedGroup','quiz')=p_group;
  if started is null or seconds is null or clock_timestamp()<started+make_interval(secs=>seconds+3) then return '{}'::jsonb; end if;
  select coalesce(jsonb_object_agg((n-1)::text,jsonb_strip_nulls(jsonb_build_object('explanation',nullif(q->>'explanation',''),'explanationImage',nullif(q->>'explanationImage',''),'explanationAudio',nullif(q->>'explanationAudio','')))),'{}'::jsonb)
    into out from jsonb_array_elements(public.luke_questions(d,c)) with ordinality t(q,n)
    where q->>'timeLimit' ~ '^[0-9]{1,4}$' and coalesce(q->>'timedGroup','quiz')=p_group;
  return out;
end $$;

revoke all on function public.get_luke_missed_comments(text,integer,text) from public,anon;
grant execute on function public.get_luke_missed_comments(text,integer,text) to authenticated;
notify pgrst,'reload schema';
commit;
