-- Tidsquiz. Spørsmål med timeLimit/timedGroup skjules for mottakeren til quizen
-- startes (start_luke_timed_quiz lagrer starttiden én gang). Svar etter fristen
-- avvises, riktige svar får fartsbonus, og brukt tid (millisekunder) lagres i resultatet.
-- Vanlige quizspørsmål, nøkler og tidligere svar er uendret.
begin;

create table if not exists public.luke_timed_starts (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day integer not null check(day between 1 and 24),
  grp text not null check(length(grp) between 1 and 20),
  started_at timestamptz not null default clock_timestamp(),
  primary key(calendar_id,user_id,day,grp)
);
alter table public.luke_timed_starts enable row level security;
revoke all on public.luke_timed_starts from public,anon,authenticated;

-- Ett spørsmål slik mottakeren får det (uten fasit).
create or replace function public.luke_safe_question(q jsonb,k text) returns jsonb
language sql immutable set search_path='' as $$
  select (q-'correctAnswers'-'acceptedAnswers'-'remote'-'explanationImage')||jsonb_build_object('answerIndex',0,'explanation','',
    'remote',jsonb_build_object('key',k,'multiple',jsonb_array_length(coalesce(q->'correctAnswers',jsonb_build_array(q->'answerIndex')))>1))||
    case when q->>'type'='text' then jsonb_build_object('acceptedAnswers','[]'::jsonb) else '{}'::jsonb end||
    case when q->>'type'='order' then jsonb_build_object('options',(select jsonb_agg(q->'options'->p order by o)
      from unnest(public.luke_order_perm(k,jsonb_array_length(q->'options'))) with ordinality u(p,o)))
      else '{}'::jsonb end
$$;

-- Skjult plassholder for tidsquiz-spørsmål før start (gyldig, men uten innhold).
create or replace function public.luke_masked_question(q jsonb,k text) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('type','text','title','Tidsquiz','options','[]'::jsonb,'answerIndex',0,'acceptedAnswers','[]'::jsonb,
    'explanation','','masked',true,'timeLimit',q->'timeLimit','timedGroup',coalesce(q->>'timedGroup','quiz'),
    'points',q->'points','remote',jsonb_build_object('key',k,'multiple',false))
$$;

create or replace function public.luke_safe_questions(d jsonb,c jsonb,p_day integer,p_offset integer) returns jsonb
language sql immutable set search_path='' as $$
  select coalesce(jsonb_agg(case when q ? 'timeLimit'
      then public.luke_masked_question(q,public.luke_question_key(p_day,p_offset+n::integer-1,q))
      else public.luke_safe_question(q,public.luke_question_key(p_day,p_offset+n::integer-1,q)) end order by n),'[]')
  from jsonb_array_elements(public.luke_primary_questions(d,c)) with ordinality t(q,n)
$$;

create or replace function public.start_luke_timed_quiz(p_calendar_id text,p_day integer,p_group text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; questions jsonb; seconds integer; started timestamptz;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  if p_group is null or length(p_group) not between 1 and 20 then raise exception 'Ugyldig tidsquiz.'; end if;
  select value into d from jsonb_array_elements(c->'doors') where (value->>'day')::integer=p_day;
  select jsonb_agg(jsonb_build_object('index',n-1,'question',public.luke_safe_question(q,public.luke_question_key(p_day,n::integer-1,q))) order by n),
    max((q->>'timeLimit')::integer)
    into questions,seconds
    from jsonb_array_elements(public.luke_questions(d,c)) with ordinality t(q,n)
    where q->>'timeLimit' ~ '^[0-9]{1,4}$' and coalesce(q->>'timedGroup','quiz')=p_group;
  if questions is null then raise exception 'Fant ikke tidsquizen.'; end if;
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp) values(p_calendar_id,uid,p_day,p_group) on conflict do nothing;
  select started_at into started from public.luke_timed_starts where calendar_id=p_calendar_id and user_id=uid and day=p_day and grp=p_group;
  return jsonb_build_object('startedAt',started,'now',clock_timestamp(),'seconds',seconds,'questions',questions);
end $$;

create or replace function public.submit_luke_answer(p_calendar_id text,p_day integer,p_index integer,p_response jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; q jsonb; k text; selected integer[]; correct integer[];
  is_right boolean; result jsonb; payload jsonb; written text; points integer; penalty integer; score numeric; hits integer; misses integer;
  n_opts integer; perm integer[]; sequence integer[]; solution integer[]; mapped integer[];
  time_limit integer; started timestamptz; elapsed numeric;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  select value into d from jsonb_array_elements(c->'doors') where (value->>'day')::integer=p_day;
  q:=public.luke_questions(d,c)->p_index;
  if q is null or p_index<0 then raise exception 'Spørsmålet finnes ikke.'; end if;
  k:=public.luke_question_key(p_day,p_index,q);
  -- Tidsquiz: må være startet, svar etter fristen avvises (litt slingringsmonn for nettverk).
  if q->>'timeLimit' ~ '^[0-9]{1,4}$' then
    time_limit:=(q->>'timeLimit')::integer;
    select s.started_at into started from public.luke_timed_starts s
      where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp=coalesce(q->>'timedGroup','quiz');
    if started is null then raise exception 'Start tidsquizen før du svarer.' using errcode='42501'; end if;
    elapsed:=round(extract(epoch from (clock_timestamp()-started))::numeric,3);
    if not exists(select 1 from public.luke_answers a where a.calendar_id=p_calendar_id and a.user_id=uid and a.question_key=k)
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
  end if;
  points:=case when q->>'points' ~ '^[0-5]$' then (q->>'points')::integer else 1 end;
  penalty:=case when q->>'penalty'='true' then 1
    when q->>'penalty' ~ '^[0-5]$' then (q->>'penalty')::integer else 0 end;
  if q->>'type'='text' then
    written:=trim(p_response->>'text');
    if written is null or written='' or length(written)>300 then raise exception 'Skriv et svar på opptil 300 tegn.'; end if;
    select exists(select 1 from jsonb_array_elements_text(q->'acceptedAnswers') a
      where lower(regexp_replace(trim(normalize(a,NFKC)),'\s+',' ','g'))=lower(regexp_replace(trim(normalize(written,NFKC)),'\s+',' ','g'))) into is_right;
    payload:=jsonb_build_object('text',written);
    score:=case when is_right then points else -penalty end;
    result:=jsonb_build_object('correct',is_right,'acceptedAnswer',q->'acceptedAnswers'->>0);
  elsif q->>'type'='order' then
    n_opts:=jsonb_array_length(q->'options');
    if jsonb_typeof(p_response->'order')<>'array' or jsonb_array_length(p_response->'order')<>n_opts then raise exception 'Sett alle alternativene i rekkefølge.'; end if;
    if exists(select 1 from jsonb_array_elements_text(p_response->'order') a where a !~ '^[0-9]+$') then raise exception 'Ugyldig rekkefølge.'; end if;
    select array_agg(a::integer order by o) into sequence from jsonb_array_elements_text(p_response->'order') with ordinality t(a,o);
    if exists(select 1 from unnest(sequence) v where v<0 or v>=n_opts) or (select count(distinct v) from unnest(sequence) v)<>n_opts then raise exception 'Ugyldig rekkefølge.'; end if;
    -- Mottakeren så alternativene i rekkefølgen perm (visningsplass j viser originalt alternativ perm[j+1]).
    perm:=public.luke_order_perm(k,n_opts);
    select array_agg(perm[v+1] order by o) into mapped from unnest(sequence) with ordinality t(v,o);
    select count(*) into hits from unnest(mapped) with ordinality t(v,o) where v=o-1;
    select array_agg(o-1 order by p) into solution from unnest(perm) with ordinality u(p,o);
    is_right:=hits=n_opts;
    payload:=jsonb_build_object('order',to_jsonb(sequence));
    -- exactOrder: alle eller ingen poeng. Ellers: poeng per riktig plassering, og minuspoeng én gang ved feil rekkefølge.
    score:=case when coalesce((q->>'exactOrder')::boolean,false) then case when is_right then points else -penalty end
      else hits*points-case when is_right then 0 else penalty end end;
    result:=jsonb_build_object('correct',is_right,'correctOrder',to_jsonb(solution),'answerOrder',to_jsonb(mapped));
  else
    if jsonb_typeof(p_response->'answers')<>'array' then raise exception 'Velg et svar.'; end if;
    if exists(select 1 from jsonb_array_elements_text(p_response->'answers') a where a !~ '^[0-9]+$') then raise exception 'Ugyldig svar.'; end if;
    select array_agg(a::integer order by a::integer) into selected from jsonb_array_elements_text(p_response->'answers') a;
    if coalesce(cardinality(selected),0)=0 or cardinality(selected)>12
      or exists(select 1 from unnest(selected) n where n<0 or n>=jsonb_array_length(q->'options'))
      or cardinality(selected)<>(select count(distinct n) from unnest(selected) n) then raise exception 'Ugyldig svar.'; end if;
    select array_agg(a::integer order by a::integer) into correct from jsonb_array_elements_text(coalesce(q->'correctAnswers',jsonb_build_array(q->'answerIndex'))) a;
    is_right:=selected=correct;
    payload:=jsonb_build_object('answers',to_jsonb(selected));
    if is_right then score:=points;
    elsif coalesce((q->>'partialCredit')::boolean,false) and cardinality(correct)>1 then
      select count(*) into hits from unnest(selected) n where n=any(correct);
      misses:=cardinality(selected)-hits;
      score:=round(hits::numeric*points/cardinality(correct)-penalty*misses,2);
    else score:=-penalty;
    end if;
    result:=jsonb_build_object('correct',is_right,'correctAnswers',to_jsonb(correct));
  end if;
  -- Fartsbonus: et riktig (positivt) svar gir opptil dobbelt så mange poeng jo raskere det kommer.
  if time_limit is not null and score>0 then
    score:=round(score*(1+greatest(0,time_limit-elapsed)/time_limit),2);
  end if;
  result:=result||jsonb_build_object('points',points,'score',score,'explanation',q->>'explanation','explanationImage',q->>'explanationImage');
  if time_limit is not null then result:=result||jsonb_build_object('seconds',least(elapsed,time_limit),'timeLimit',time_limit); end if;
  insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values(p_calendar_id,uid,k,payload,result) on conflict do nothing;
  select response||jsonb_build_object('result',a.result) into payload from public.luke_answers a where calendar_id=p_calendar_id and a.user_id=uid and question_key=k;
  return jsonb_build_object('key',k,'attempt',payload);
end $$;

revoke all on function public.luke_safe_question(jsonb,text),public.luke_masked_question(jsonb,text),
  public.luke_safe_questions(jsonb,jsonb,integer,integer),public.start_luke_timed_quiz(text,integer,text),
  public.submit_luke_answer(text,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.start_luke_timed_quiz(text,integer,text),public.submit_luke_answer(text,integer,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
