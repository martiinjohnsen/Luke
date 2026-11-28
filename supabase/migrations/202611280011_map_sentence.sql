-- Kart som ny innholdsboks (door.map = {query,url}) og setningsgåte.
-- Setningsgåten er et «Riktig rekkefølge»-spørsmål med sentence=true og tidsfrist:
-- den skjulte plassholderen forteller nå at det er en setningsgåte, og like ord
-- teller som riktig plassering uansett hvilket av dem som står hvor.
-- Eksisterende kalendere, nøkler og svar er uendret.
begin;

create or replace function public.luke_guard_calendar_media() returns trigger
language plpgsql security definer set search_path='' as $$
declare attachment record; d jsonb; k text; e jsonb; allowed text[];
begin
  for d in select value from jsonb_array_elements(new.document->'doors') loop
    if d ? 'extra' then
      if jsonb_typeof(d->'extra') is distinct from 'object' then raise exception 'Ugyldige innholdsbokser.'; end if;
      for k,e in select * from jsonb_each(d->'extra') loop
        if k !~ '^(giftcard|image|audio|video|link|map|quiz|activity|scratch):[23]$' or jsonb_typeof(e) is distinct from 'object'
          or e ? 'extra' or e->>'day' is distinct from d->>'day' or e->>'kind' is distinct from 'message'
          or e->>'title' is distinct from '' or e->>'body' is distinct from ''
          or e->'contentOrder' is distinct from jsonb_build_array(split_part(k,':',1)) then raise exception 'Opptil tre bokser av hver innholdstype er tillatt.'; end if;
        allowed:=array['day','kind','title','body','contentOrder']||case split_part(k,':',1)
          when 'giftcard' then array['giftCard'] when 'image' then array['image','imageAlt'] when 'audio' then array['audio']
          when 'video' then array['videoUrl'] when 'link' then array['link'] when 'quiz' then array['questions'] when 'activity' then array['activity'] when 'scratch' then array['scratch'] when 'map' then array['map'] end;
        if exists(select 1 from jsonb_object_keys(e) field where not field=any(allowed)) then raise exception 'Ugyldig innholdsboks.'; end if;
        if e ? 'questions' and (jsonb_typeof(e->'questions') is distinct from 'array' or jsonb_array_length(e->'questions')>32) then raise exception 'For mange spørsmål i quizboksen.'; end if;
      end loop;
    end if;
    if d ? 'contentOrder' then
      if jsonb_typeof(d->'contentOrder') is distinct from 'array' or jsonb_array_length(d->'contentOrder')>22
        or exists(select 1 from jsonb_array_elements_text(d->'contentOrder') id where id !~ '^(giftcard|image|audio|video|link|map|quiz|activity|scratch)(:[23])?$|^effect$'
          or (strpos(id,':')>0 and not coalesce(d->'extra','{}') ? id))
        or (select count(distinct id) from jsonb_array_elements_text(d->'contentOrder') id)<>jsonb_array_length(d->'contentOrder') then raise exception 'Ugyldig rekkefølge på innholdsbokser.'; end if;
    end if;
  end loop;
  perform 1 from public.luke_media where path in (select substring(source from 12) from public.luke_door_media(new.document)) order by path for share;
  for attachment in select * from public.luke_door_media(new.document) loop
    if not exists(select 1 from public.luke_media where path=substring(attachment.source from 12) and calendar_id=new.id
      and day=attachment.day and scope='door' and user_id=new.owner_id and uploaded_at is not null and not deleting) then
      raise exception 'Vedlegget er ikke tilgjengelig for denne luka. Legg det til på nytt.'; end if;
  end loop;
  return new;
end $$;

create or replace function public.luke_masked_question(q jsonb,k text) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('type','text','title',case when q->>'sentence'='true' then 'Setningsgåte' else 'Tidsquiz' end,
    'options','[]'::jsonb,'answerIndex',0,'acceptedAnswers','[]'::jsonb,
    'explanation','','masked',true,'timeLimit',q->'timeLimit','timedGroup',coalesce(q->>'timedGroup','quiz'),
    'points',q->'points','remote',jsonb_build_object('key',k,'multiple',false))||
    case when q->>'sentence'='true' then jsonb_build_object('sentence',true) else '{}'::jsonb end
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
    perm:=public.luke_order_perm(k,n_opts);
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
  result:=result||jsonb_build_object('points',points,'score',score,'explanation',q->>'explanation','explanationImage',q->>'explanationImage');
  if time_limit is not null then result:=result||jsonb_build_object('seconds',least(elapsed,time_limit),'timeLimit',time_limit); end if;
  insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values(p_calendar_id,uid,k,payload,result) on conflict do nothing;
  select response||jsonb_build_object('result',a.result) into payload from public.luke_answers a where calendar_id=p_calendar_id and a.user_id=uid and question_key=k;
  return jsonb_build_object('key',k,'attempt',payload);
end $$;

revoke all on function public.luke_guard_calendar_media(),public.luke_masked_question(jsonb,text),
  public.submit_luke_answer(text,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.submit_luke_answer(text,integer,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
