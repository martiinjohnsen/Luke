-- Eieren kan velge rekkefølgen mottakeren ser alternativene/ordene i (q.shuffle,
-- en permutasjon av alternativindeksene). Uten shuffle brukes den faste
-- tilfeldige rekkefølgen som før. Kommentar til besvarelsen kan ha lyd
-- (explanationAudio) i tillegg til bilde; lyden skjules til svaret er sendt.
-- Forhåndsvisningen lagrer brukt tid på tidsquiz sammen med svaret.
-- Nøkler for eksisterende spørsmål er uendret.
begin;

create or replace function public.luke_question_key(p_day integer,p_index integer,q jsonb) returns text
language sql immutable set search_path='' as $$
  select p_day::text||'-'||p_index::text||'-'||md5((q-'points'-'penalty'-'partialCredit'-'explanationImage'-'exactOrder'-'explanationAudio')::text)
$$;

-- Visningsrekkefølgen: eierens valg hvis gyldig, ellers fast tilfeldig.
create or replace function public.luke_question_perm(q jsonb,k text) returns integer[]
language plpgsql immutable set search_path='' as $$
declare n integer:=coalesce(jsonb_array_length(q->'options'),0); chosen integer[];
begin
  if jsonb_typeof(q->'shuffle')='array' and jsonb_array_length(q->'shuffle')=n
    and not exists(select 1 from jsonb_array_elements_text(q->'shuffle') v where v !~ '^[0-9]{1,2}$') then
    select array_agg(v::integer order by o) into chosen from jsonb_array_elements_text(q->'shuffle') with ordinality t(v,o);
    if (select array_agg(v order by v) from unnest(chosen) v)=(select array_agg(i order by i) from generate_series(0,n-1) i) then
      return chosen;
    end if;
  end if;
  return public.luke_order_perm(k,n);
end $$;

create or replace function public.luke_safe_question(q jsonb,k text) returns jsonb
language sql immutable set search_path='' as $$
  select (q-'correctAnswers'-'acceptedAnswers'-'remote'-'explanationImage'-'explanationAudio'-'shuffle')||jsonb_build_object('answerIndex',0,'explanation','',
    'remote',jsonb_build_object('key',k,'multiple',jsonb_array_length(coalesce(q->'correctAnswers',jsonb_build_array(q->'answerIndex')))>1))||
    case when q->>'type'='text' then jsonb_build_object('acceptedAnswers','[]'::jsonb) else '{}'::jsonb end||
    case when q->>'type'='order' then jsonb_build_object('options',(select jsonb_agg(q->'options'->p order by o)
      from unnest(public.luke_question_perm(q,k)) with ordinality u(p,o)))
      else '{}'::jsonb end
$$;

create or replace function public.luke_door_media(c jsonb) returns table(source text,day integer)
language sql immutable set search_path='' as $$
  select v.source,(d->>'day')::integer from jsonb_array_elements(c->'doors') d
  cross join lateral (select d as payload union all select value from jsonb_each(coalesce(d->'extra','{}'))) p
  cross join lateral (
    select p.payload->>'image' source union all
    select p.payload->>'audio' union all
    select p.payload->'scratch'->>'image' union all
    select q->>'explanationImage' from jsonb_array_elements(coalesce(p.payload->'questions','[]')) q union all
    select q->>'explanationAudio' from jsonb_array_elements(coalesce(p.payload->'questions','[]')) q
  ) v where v.source like 'luke-media:%'
$$;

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
    perm:=public.luke_question_perm(q,k);
    select array_agg(perm[v+1] order by o) into mapped from unnest(sequence) with ordinality t(v,o);
    -- Like ord/alternativer (f.eks. «det» to ganger i en setning) teller som riktig plassering.
    select count(*) into hits from unnest(mapped) with ordinality t(v,o)
      where v=o-1 or lower(trim(q->'options'->>v))=lower(trim(q->'options'->>(o::integer-1)));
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
  result:=result||jsonb_build_object('points',points,'score',score,'explanation',q->>'explanation','explanationImage',q->>'explanationImage','explanationAudio',q->>'explanationAudio');
  if time_limit is not null then result:=result||jsonb_build_object('seconds',least(elapsed,time_limit),'timeLimit',time_limit); end if;
  insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values(p_calendar_id,uid,k,payload,result) on conflict do nothing;
  select response||jsonb_build_object('result',a.result) into payload from public.luke_answers a where calendar_id=p_calendar_id and a.user_id=uid and question_key=k;
  return jsonb_build_object('key',k,'attempt',payload);
end $$;

-- Forhåndsvisning: brukt tid lagres sammen med svaret.
create or replace function public.luke_preview_payload(p jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare k text; v jsonb; response jsonb; answers jsonb := '{}'; opened jsonb; choices integer[]; fields integer;
begin
  if p is null or jsonb_typeof(p)<>'object' or octet_length(p::text)>1200000
    or coalesce(jsonb_typeof(p->'opened'),'')<>'array'
    or coalesce(jsonb_typeof(p->'answers'),'')<>'object' then
    raise exception 'Ugyldig prøvefremdrift.';
  end if;
  if jsonb_array_length(p->'opened')>24 or (select count(*) from jsonb_object_keys(p->'answers'))>2304 then
    raise exception 'For mye prøvefremdrift.';
  end if;
  if exists(select 1 from jsonb_array_elements(p->'opened') n
    where jsonb_typeof(n)<>'number' or n::text !~ '^([1-9]|1[0-9]|2[0-4])$') then
    raise exception 'Ugyldig lukenummer.';
  end if;
  select coalesce(jsonb_agg(n order by n),'[]') into opened
    from (select distinct value::integer n from jsonb_array_elements_text(p->'opened')) ds;
  for k,v in select * from jsonb_each(p->'answers') loop
    if k !~ '^([1-9]|1[0-9]|2[0-4])-[0-9]{1,2}-[a-z0-9]{1,32}$' or jsonb_typeof(v)<>'object' then
      raise exception 'Ugyldig prøvesvar.';
    end if;
    fields := (v ? 'answer')::integer + (v ? 'answers')::integer + (v ? 'text')::integer + (v ? 'order')::integer;
    if fields<>1 then raise exception 'Ugyldig prøvesvar.'; end if;
    if v ? 'text' then
      if jsonb_typeof(v->'text')<>'string' or length(trim(v->>'text'))=0 or length(v->>'text')>300 then
        raise exception 'Skriv et svar på opptil 300 tegn.';
      end if;
      response := jsonb_build_object('text',v->>'text');
    elsif v ? 'order' then
      if jsonb_typeof(v->'order')<>'array' or jsonb_array_length(v->'order') not between 2 and 12 or exists (
        select 1 from jsonb_array_elements(v->'order') n where jsonb_typeof(n)<>'number' or n::text !~ '^([0-9]|1[01])$'
      ) then raise exception 'Ugyldig rekkefølge.'; end if;
      if (select count(distinct value) from jsonb_array_elements_text(v->'order'))<>jsonb_array_length(v->'order')
        or exists(select 1 from jsonb_array_elements_text(v->'order') n where n::integer>=jsonb_array_length(v->'order')) then
        raise exception 'Ugyldig rekkefølge.'; end if;
      response := jsonb_build_object('order',v->'order');
    elsif v ? 'answer' then
      if jsonb_typeof(v->'answer')<>'number' or v->>'answer' !~ '^([0-9]|1[01])$' then raise exception 'Ugyldig svaralternativ.'; end if;
      response := jsonb_build_object('answer',v->'answer');
    else
      if jsonb_typeof(v->'answers')<>'array' then raise exception 'Velg et svar.'; end if;
      if jsonb_array_length(v->'answers') not between 1 and 12 or exists (
        select 1 from jsonb_array_elements(v->'answers') n where jsonb_typeof(n)<>'number' or n::text !~ '^([0-9]|1[01])$'
      ) then raise exception 'Ugyldige svaralternativer.'; end if;
      select array_agg(value::integer order by value::integer) into choices from jsonb_array_elements_text(v->'answers');
      if cardinality(choices)<>(select count(distinct n) from unnest(choices) n) then raise exception 'Ugyldige svaralternativer.'; end if;
      response := jsonb_build_object('answers',to_jsonb(choices));
    end if;
    -- Tidsquiz/setningsgåte i forhåndsvisning: brukt tid følger svaret.
    if jsonb_typeof(v->'seconds')='number' and (v->>'seconds')::numeric between 0 and 3600 then
      response := response || jsonb_build_object('seconds',round((v->>'seconds')::numeric,3));
    end if;
    answers := answers || jsonb_build_object(k,response);
  end loop;
  return jsonb_build_object('opened',opened,'answers',answers);
end $$;

revoke all on function public.luke_question_key(integer,integer,jsonb),public.luke_question_perm(jsonb,text),public.luke_safe_question(jsonb,text),
  public.luke_door_media(jsonb),public.luke_preview_payload(jsonb),public.submit_luke_answer(text,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.submit_luke_answer(text,integer,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
