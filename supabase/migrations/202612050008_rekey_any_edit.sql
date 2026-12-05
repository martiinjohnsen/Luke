-- Endrer eieren et spørsmål som allerede er besvart (tekst, bokstaver, tid, poeng …), flyttes svarene til den nye nøkkelen,
-- så alle som har gjennomført beholder svaret og får poengene regnet ut etter de nye innstillingene.
-- Før ble svarene bare flyttet når fasiten eller forklaringen var endret; ellers ble de liggende igjen og telte 0.
begin;

create or replace function public.luke_rekey_answers() returns trigger
language plpgsql security definer set search_path='' as $$
declare dy integer; oq jsonb; nq jsonb; i integer; ok text; nk text; moved integer:=0; n integer; correct integer[];
begin
  if new.document is not distinct from old.document then return new; end if;
  for dy in 1..24 loop
    oq:=public.luke_questions(public.luke_door_at(old.document,dy),old.document);
    nq:=public.luke_questions(public.luke_door_at(new.document,dy),new.document);
    if oq is null or nq is null then continue; end if;
    for i in 0..least(jsonb_array_length(oq),jsonb_array_length(nq))-1 loop
      ok:=public.luke_question_key(dy,i,oq->i); nk:=public.luke_question_key(dy,i,nq->i);
      -- Samme plass i luka og samme spørsmålstype: svarene følger med, uansett hva som er endret.
      if ok=nk or coalesce(oq->i->>'type','choice')<>coalesce(nq->i->>'type','choice') then continue; end if;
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
revoke all on function public.luke_rekey_answers() from public,anon,authenticated;

-- Ordgåten 5. desember i Martins Julekalender ble endret i dag tidlig: to svar lå igjen under den gamle nøkkelen.
update public.luke_answers a set question_key='5-1-b868ff582519b43a04a67c75f60d6c5e'
where a.calendar_id='83f1b1f1-0813-4e8a-bd98-213e6cdd5687' and a.question_key='5-1-e95272853955234fa1b35a321e72fe8f'
  and not exists(select 1 from public.luke_answers b where b.calendar_id=a.calendar_id and b.user_id=a.user_id and b.question_key='5-1-b868ff582519b43a04a67c75f60d6c5e');
delete from public.luke_score_cache where calendar_id='83f1b1f1-0813-4e8a-bd98-213e6cdd5687';
notify pgrst,'reload schema';
commit;
