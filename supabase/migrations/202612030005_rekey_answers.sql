-- Svarnøkkelen er laget av spørsmålet. Endrer eieren bare fasiten (godkjente svar, riktige alternativer)
-- eller forklaringen i et spørsmål som allerede er besvart, flyttes svarene til den nye nøkkelen og rettes på nytt.
-- Før ble svarene liggende igjen under den gamle nøkkelen, og alle så ut som de ikke hadde svart.
begin;

-- Poeng for et svar slik submit_luke_answer regner dem (med fartsbonus på tid).
create or replace function public.luke_regraded_score(q jsonb,res jsonb,is_right boolean,hits integer default null,picked integer default null,n_correct integer default null) returns numeric
language sql immutable set search_path='' as $$
  select case
    when is_right then round((case when q->>'points' ~ '^[0-5]$' then (q->>'points')::integer else 1 end)
      *case when res->>'timeLimit' ~ '^[0-9.]+$' and res->>'seconds' ~ '^[0-9.]+$' and (res->>'timeLimit')::numeric>0
        then 1+greatest(0,(res->>'timeLimit')::numeric-(res->>'seconds')::numeric)/(res->>'timeLimit')::numeric else 1 end,2)
    when hits is not null and coalesce((q->>'partialCredit')::boolean,false) and n_correct>1 then
      round(hits::numeric*(case when q->>'points' ~ '^[0-5]$' then (q->>'points')::integer else 1 end)/n_correct
        -(case when q->>'penalty'='true' then 1 when q->>'penalty' ~ '^[0-5]$' then (q->>'penalty')::integer else 0 end)*(picked-hits),2)
    else -(case when q->>'penalty'='true' then 1 when q->>'penalty' ~ '^[0-5]$' then (q->>'penalty')::integer else 0 end) end
$$;

create or replace function public.luke_rekey_answers() returns trigger
language plpgsql security definer set search_path='' as $$
declare dy integer; oq jsonb; nq jsonb; i integer; ok text; nk text; moved integer:=0; n integer; correct integer[];
  facit constant text[]:=array['acceptedAnswers','correctAnswers','answerIndex','anyCorrect','explanation'];
begin
  if new.document is not distinct from old.document then return new; end if;
  for dy in 1..24 loop
    oq:=public.luke_questions(public.luke_door_at(old.document,dy),old.document);
    nq:=public.luke_questions(public.luke_door_at(new.document,dy),new.document);
    if oq is null or nq is null then continue; end if;
    for i in 0..least(jsonb_array_length(oq),jsonb_array_length(nq))-1 loop
      ok:=public.luke_question_key(dy,i,oq->i); nk:=public.luke_question_key(dy,i,nq->i);
      -- Samme spørsmål når alt utenom fasiten og forklaringen er likt.
      if ok=nk or ((oq->i)-facit)<>((nq->i)-facit) then continue; end if;
      if not exists(select 1 from public.luke_answers a where a.calendar_id=new.id and a.question_key=ok) then continue; end if;
      if nq->i->>'type'='text' then
        update public.luke_answers a set question_key=nk,result=a.result||jsonb_build_object('correct',x.r,'acceptedAnswer',nq->i->'acceptedAnswers'->>0,
            'score',public.luke_regraded_score(nq->i,a.result,x.r),'explanation',nq->i->>'explanation')
        from (select b.user_id,exists(select 1 from jsonb_array_elements_text(nq->i->'acceptedAnswers') t
            where lower(regexp_replace(trim(normalize(t,NFKC)),'\s+',' ','g'))=lower(regexp_replace(trim(normalize(b.response->>'text',NFKC)),'\s+',' ','g'))) r
          from public.luke_answers b where b.calendar_id=new.id and b.question_key=ok) x
        where a.calendar_id=new.id and a.question_key=ok and a.user_id=x.user_id
          and not exists(select 1 from public.luke_answers c where c.calendar_id=new.id and c.user_id=a.user_id and c.question_key=nk);
      elsif nq->i->>'type'='order' then
        update public.luke_answers a set question_key=nk,result=a.result||jsonb_build_object('explanation',nq->i->>'explanation')
        where a.calendar_id=new.id and a.question_key=ok
          and not exists(select 1 from public.luke_answers c where c.calendar_id=new.id and c.user_id=a.user_id and c.question_key=nk);
      else
        select array_agg(t::integer order by t::integer) into correct from jsonb_array_elements_text(coalesce(nq->i->'correctAnswers',jsonb_build_array(nq->i->'answerIndex'))) t where t ~ '^[0-9]+$';
        update public.luke_answers a set question_key=nk,result=a.result||jsonb_build_object('correct',x.r,'correctAnswers',to_jsonb(correct),
            'score',public.luke_regraded_score(nq->i,a.result,x.r,x.hits,x.picked,cardinality(correct)),'explanation',nq->i->>'explanation')
        from (select b.user_id,
            case when nq->i->>'anyCorrect'='true' and cardinality(correct)>1 then cardinality(s.sel)=1 and s.sel[1]=any(correct) else s.sel=correct end r,
            (select count(*) from unnest(s.sel) v where v=any(correct))::integer hits,cardinality(s.sel) picked
          from public.luke_answers b cross join lateral (select array_agg(t::integer order by t::integer) sel from jsonb_array_elements_text(b.response->'answers') t where t ~ '^[0-9]+$') s
          where b.calendar_id=new.id and b.question_key=ok) x
        where a.calendar_id=new.id and a.question_key=ok and a.user_id=x.user_id
          and not exists(select 1 from public.luke_answers c where c.calendar_id=new.id and c.user_id=a.user_id and c.question_key=nk);
      end if;
      get diagnostics n=row_count; moved:=moved+n;
    end loop;
  end loop;
  if moved>0 then delete from public.luke_score_cache where calendar_id=new.id; end if;
  return new;
end $$;
revoke all on function public.luke_rekey_answers(),public.luke_regraded_score(jsonb,jsonb,boolean,integer,integer,integer) from public,anon,authenticated;
drop trigger if exists luke_rekey_answers on public.luke_calendars;
create trigger luke_rekey_answers after update of document on public.luke_calendars for each row execute function public.luke_rekey_answers();

-- Svar som allerede er rettet til riktig for hånd (3. des.), får også riktige poeng.
update public.luke_answers a set result=a.result||jsonb_build_object('score',round(coalesce((a.result->>'points')::numeric,1)
    *case when a.result->>'timeLimit' ~ '^[0-9.]+$' and a.result->>'seconds' ~ '^[0-9.]+$' and (a.result->>'timeLimit')::numeric>0
      then 1+greatest(0,(a.result->>'timeLimit')::numeric-(a.result->>'seconds')::numeric)/(a.result->>'timeLimit')::numeric else 1 end,2))
where a.response ? 'text' and coalesce((a.result->>'correct')::boolean,false) and coalesce((a.result->>'score')::numeric,0)<=0;
notify pgrst,'reload schema';
commit;
