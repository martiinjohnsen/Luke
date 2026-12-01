-- Setnings- og ordgåte på tid: fingeravtrykk av riktig rekkefølge i spørsmålene man får ved start, så appen godkjenner automatisk.
begin;

create or replace function public.start_luke_timed_quiz(p_calendar_id text,p_day integer,p_group text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; questions jsonb; seconds integer; started timestamptz;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  if p_group is null or length(p_group) not between 1 and 20 then raise exception 'Ugyldig tidsquiz.'; end if;
  select value into d from jsonb_array_elements(c->'doors') where (value->>'day')::integer=p_day;
  -- Setnings- og ordgåter får et fingeravtrykk av riktig rekkefølge (sha256 av nøkkel og ordene), så appen kan godkjenne
    -- automatisk når ordene står riktig – uten at svaret sendes til telefonen.
    select jsonb_agg(jsonb_build_object('index',n-1,'question',public.luke_safe_question(q,public.luke_question_key(p_day,n::integer-1,q))
      ||case when q->>'type'='order' and coalesce((q->>'sentence')::boolean,false) then jsonb_build_object('check',encode(sha256(convert_to(
        public.luke_question_key(p_day,n::integer-1,q)||':'||(select string_agg(o.value,' ' order by o.ordinality) from jsonb_array_elements_text(q->'options') with ordinality o),'UTF8')),'hex')) else '{}'::jsonb end) order by n),
    max((q->>'timeLimit')::integer)
    into questions,seconds
    from jsonb_array_elements(public.luke_questions(d,c)) with ordinality t(q,n)
    where q->>'timeLimit' ~ '^[0-9]{1,4}$' and coalesce(q->>'timedGroup','quiz')=p_group;
  if questions is null then raise exception 'Fant ikke tidsquizen.'; end if;
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp) values(p_calendar_id,uid,p_day,p_group) on conflict do nothing;
  select started_at into started from public.luke_timed_starts where calendar_id=p_calendar_id and user_id=uid and day=p_day and grp=p_group;
  return jsonb_build_object('startedAt',started,'now',clock_timestamp(),'seconds',seconds,'questions',questions);
end $$;

grant execute on function public.start_luke_timed_quiz(text,integer,text) to authenticated;
notify pgrst,'reload schema';
commit;
