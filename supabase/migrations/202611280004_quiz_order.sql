-- Quiz question type "order" (Riktig rekkefølge). The owner writes the options in
-- the correct order; recipients receive them in a stable shuffled order and drag
-- them into place. Points are given per correct position (minus penalty per wrong
-- position). Existing questions, answers and question keys are unchanged.
begin;

create or replace function public.luke_order_perm(p_key text,n integer) returns integer[]
language plpgsql immutable set search_path='' as $$
declare perm integer[];
begin
  if n is null or n<1 then return '{}'; end if;
  select array_agg(i order by md5(p_key||':'||i::text)) into perm from generate_series(0,n-1) i;
  -- Never hand out the correct order as the starting order.
  if n>1 and perm=(select array_agg(i order by i) from generate_series(0,n-1) i) then
    perm:=perm[2:n]||perm[1:1];
  end if;
  return perm;
end $$;

create or replace function public.luke_safe_questions(d jsonb,c jsonb,p_day integer,p_offset integer) returns jsonb
language sql immutable set search_path='' as $$
  select coalesce(jsonb_agg((q-'correctAnswers'-'acceptedAnswers'-'remote'-'explanationImage')||jsonb_build_object('answerIndex',0,'explanation','',
    'remote',jsonb_build_object('key',public.luke_question_key(p_day,p_offset+n::integer-1,q),
    'multiple',jsonb_array_length(coalesce(q->'correctAnswers',jsonb_build_array(q->'answerIndex')))>1))||
    case when q->>'type'='text' then jsonb_build_object('acceptedAnswers','[]'::jsonb) else '{}'::jsonb end||
    case when q->>'type'='order' then jsonb_build_object('options',(select jsonb_agg(q->'options'->p order by o)
      from unnest(public.luke_order_perm(public.luke_question_key(p_day,p_offset+n::integer-1,q),jsonb_array_length(q->'options'))) with ordinality u(p,o)))
      else '{}'::jsonb end order by n),'[]')
  from jsonb_array_elements(public.luke_primary_questions(d,c)) with ordinality t(q,n)
$$;

create or replace function public.submit_luke_answer(p_calendar_id text,p_day integer,p_index integer,p_response jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; q jsonb; k text; selected integer[]; correct integer[];
  is_right boolean; result jsonb; payload jsonb; written text; points integer; penalty integer; score numeric; hits integer; misses integer;
  n_opts integer; perm integer[]; sequence integer[]; solution integer[]; mapped integer[];
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  select value into d from jsonb_array_elements(c->'doors') where (value->>'day')::integer=p_day;
  q:=public.luke_questions(d,c)->p_index;
  if q is null or p_index<0 then raise exception 'Spørsmålet finnes ikke.'; end if;
  k:=public.luke_question_key(p_day,p_index,q);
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
    score:=case when is_right then points else round(hits::numeric*points/n_opts-penalty*(n_opts-hits),2) end;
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
  result:=result||jsonb_build_object('points',points,'score',score,'explanation',q->>'explanation','explanationImage',q->>'explanationImage');
  insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values(p_calendar_id,uid,k,payload,result) on conflict do nothing;
  select response||jsonb_build_object('result',a.result) into payload from public.luke_answers a where calendar_id=p_calendar_id and a.user_id=uid and question_key=k;
  return jsonb_build_object('key',k,'attempt',payload);
end $$;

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
    answers := answers || jsonb_build_object(k,response);
  end loop;
  return jsonb_build_object('opened',opened,'answers',answers);
end $$;

revoke all on function public.luke_order_perm(text,integer),public.luke_safe_questions(jsonb,jsonb,integer,integer),public.luke_preview_payload(jsonb) from public,anon,authenticated;
revoke all on function public.submit_luke_answer(text,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.submit_luke_answer(text,integer,integer,jsonb) to authenticated;
commit;
