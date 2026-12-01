-- Rettferdig tid (1. desember 2026): tiden i tidsquiz, setnings-/ordgåte, memory, puslespill og finn forskjellen måles på telefonen
-- (fra spørsmålet/spillet vises til man svarer), så ventetid på nettet ikke teller. Tjeneren godtar telefonens tid bare hvis den er
-- høyst tjenerens egen måling (+0,5 s for klokkeforskjell) og høyst 8 s kortere; ellers brukes grensen.
begin;

create or replace function public.luke_fair_seconds(p_server numeric,p_client text) returns numeric
language sql immutable set search_path='' as $$
  select case when p_client ~ '^[0-9]{1,5}(\.[0-9]+)?$' and p_client::numeric<=p_server+0.5
    then round(greatest(p_client::numeric,p_server-8,0),3) else p_server end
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
    -- Tiden måles på telefonen (fra spørsmålet vises til man trykker), så ventetid på nettet ikke teller.
    elapsed:=public.luke_fair_seconds(round(extract(epoch from (clock_timestamp()-started))::numeric,3),p_response->>'clientSeconds');
    if not exists(select 1 from public.luke_answers a where a.calendar_id=p_calendar_id and a.user_id=uid and a.question_key=k)
      and elapsed>time_limit+1 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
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
    -- «Ett riktig holder»: mottakeren velger ett alternativ, og ett av de riktige er nok.
    if q->>'anyCorrect'='true' and cardinality(correct)>1 then
      is_right:=cardinality(selected)=1 and selected[1]=any(correct);
    else
      is_right:=selected=correct;
    end if;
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

create or replace function public.submit_luke_entry(p_calendar_id text,p_day integer,p_block text,p_value jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz; elapsed numeric; time_limit integer;
  body text; image text; audio text; ms numeric; ok boolean; misses integer;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('number','challenge','memory','puzzle','collect','reaction','steal','either','whack','spot') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'; end if;
  if jsonb_typeof(p_value) is distinct from 'object' then raise exception 'Ugyldig innsending.'; end if;
  if p_block='number' then
    if p_value->>'number' !~ '^[1-5]$' then raise exception 'Velg et tall fra 1 til 5.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'number',jsonb_build_object('number',(p_value->>'number')::integer))
      on conflict do nothing;
  elsif p_block='collect' then
    -- Avsenderen velger 2–20 bokser; verdiene fordeles jevnt fra 100 og ned (rundet til nærmeste 10, eller 5 ved over 10 bokser).
    if coalesce(p_value->>'box','') !~ '^[0-9]{1,3}$' or not exists(
      select 1 from generate_series(0,coalesce(case when d->'collect'->>'boxes' ~ '^([2-9]|1[0-9]|20)$' then (d->'collect'->>'boxes')::integer end,10)-1) i
      cross join (select coalesce(case when d->'collect'->>'boxes' ~ '^([2-9]|1[0-9]|20)$' then (d->'collect'->>'boxes')::integer end,10) n) k
      where round(100.0*(k.n-i)/k.n/case when k.n>10 then 5 else 10 end)*case when k.n>10 then 5 else 10 end=(p_value->>'box')::integer) then raise exception 'Velg en av boksene.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'collect',jsonb_build_object('box',(p_value->>'box')::integer))
      on conflict do nothing;
  elsif p_block='either' then
    if coalesce(p_value->>'choice','') not in ('a','b') then raise exception 'Velg et av alternativene.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'either',jsonb_build_object('choice',p_value->>'choice'))
      on conflict do nothing;
  elsif p_block='steal' then
    if coalesce(p_value->>'choice','') not in ('share','steal') then raise exception 'Velg «Del» eller «Stjel».'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'steal',jsonb_build_object('choice',p_value->>'choice'))
      on conflict do nothing;
  elsif p_block='challenge' then
    body:=left(coalesce(trim(p_value->>'text'),''),3000);
    image:=nullif(p_value->>'image',''); audio:=nullif(p_value->>'audio','');
    if body='' and image is null and audio is null then raise exception 'Skriv noe, eller legg ved et bilde eller en lyd.'; end if;
    if (image is not null and not exists(select 1 from public.luke_media m where 'luke-media:'||m.path=image and m.calendar_id=p_calendar_id
        and m.user_id=uid and m.day=p_day and m.scope='reply' and m.uploaded_at is not null and not m.deleting and m.mime_type like 'image/%'))
      or (audio is not null and not exists(select 1 from public.luke_media m where 'luke-media:'||m.path=audio and m.calendar_id=p_calendar_id
        and m.user_id=uid and m.day=p_day and m.scope='reply' and m.uploaded_at is not null and not m.deleting and m.mime_type like 'audio/%')) then
      raise exception 'Vedlegget er ikke tilgjengelig. Legg det til på nytt.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'challenge',
      jsonb_build_object('text',body,'image',image,'audio',audio))
      on conflict do nothing;
  elsif p_block='reaction' then
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:reaction';
    if started is null then raise exception 'Start før du sender inn.' using errcode='42501'; end if;
    elapsed:=extract(epoch from (clock_timestamp()-started))::numeric;
    ms:=case when p_value->>'ms' ~ '^[0-9]{1,5}(\.[0-9]+)?$' then round((p_value->>'ms')::numeric) end;
    -- Godkjent bare når riktig figur ble trykket, tiden er menneskelig mulig (100 ms–10 s),
    -- figurene kan ha vist seg (minst 2,5 s etter start; de kommer etter 3–5 s) og det ikke tok over et halvt minutt.
    ok:=coalesce((p_value->>'correct')::boolean,false) and ms between 100 and 10000 and elapsed>=2.5 and elapsed<=40;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'reaction',
      jsonb_build_object('ok',ok,'ms',case when ok then ms end,'reason',case when ok then null when coalesce((p_value->>'early')::boolean,false) then 'early' when elapsed>40 then 'late' else 'wrong' end),
      case when ok then ms/1000 end)
      on conflict do nothing;
  elsif p_block='whack' then
    time_limit:=case when d->'whack'->>'timeLimit' ~ '^[0-9]{1,4}$' then (d->'whack'->>'timeLimit')::integer else 30 end;
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:whack';
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    -- Resultatet sendes når spilletiden er ute (litt slingringsmonn for klokka på enheten).
    if extract(epoch from (clock_timestamp()-started))<time_limit-2 then raise exception 'Spillet er ikke ferdig ennå.'; end if;
    if coalesce(p_value->>'hits','') !~ '^[0-9]{1,3}$' or coalesce(p_value->>'elves','') !~ '^[0-9]{1,3}$'
      or (p_value->>'hits')::integer>round(64*time_limit/30.0) or (p_value->>'elves')::integer>round(32*time_limit/30.0) then raise exception 'Ugyldig resultat.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'whack',
      jsonb_build_object('hits',(p_value->>'hits')::integer,'elves',(p_value->>'elves')::integer))
      on conflict do nothing;
  elsif p_block='spot' then
    time_limit:=case when d->'spot'->>'timeLimit' ~ '^[0-9]{1,4}$' then (d->'spot'->>'timeLimit')::integer else 30 end;
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:spot';
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    elapsed:=public.luke_fair_seconds(round(extract(epoch from (clock_timestamp()-started))::numeric,3),p_value->>'clientSeconds');
    -- Hvert feil trykk tar 1 sekund av tiden (tiden går ut tidligere).
    misses:=case when p_value->>'misses' ~ '^[0-9]{1,3}$' then least(50,(p_value->>'misses')::integer) else 0 end;
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block='spot')
      and elapsed+misses>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'spot',jsonb_build_object('misses',misses),least(elapsed+misses,time_limit))
      on conflict do nothing;
  else
    time_limit:=coalesce((d->p_block->>'timeLimit')::integer,120);
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:'||p_block;
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    -- Tiden måles på telefonen (fra spillet vises til det er løst), så ventetid på nettet ikke teller.
    elapsed:=public.luke_fair_seconds(round(extract(epoch from (clock_timestamp()-started))::numeric,3),p_value->>'clientSeconds');
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block)
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,p_block,'{}',least(elapsed,time_limit))
      on conflict do nothing;
  end if;
  return public.luke_entry_state(p_calendar_id,p_day,uid);
end $$;

revoke all on function public.luke_fair_seconds(numeric,text) from public,anon,authenticated;
grant execute on function public.submit_luke_answer(text,integer,integer,jsonb),public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
