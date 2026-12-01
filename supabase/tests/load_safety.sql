begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a9100000-0000-4000-8000-000000000001','ls-owner@example.invalid',now()),('a9100000-0000-4000-8000-000000000002','ls-a@example.invalid',now()),
 ('a9100000-0000-4000-8000-000000000003','ls-b@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ls-test','a9100000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('number','reaction'),
    'number',jsonb_build_object('maxScore',100),'reaction',jsonb_build_object('count',4,'target','sym:heart','maxScore',40,'minusScore',20)))));
insert into public.luke_members(calendar_id,user_id) values('ls-test','a9100000-0000-4000-8000-000000000002'),('ls-test','a9100000-0000-4000-8000-000000000003');
set local luke.score_cache_seconds='20';
-- Poengene for hele kalenderen mellomlagres: samme svar som uten mellomlagring, og neste kall bruker lagret utregning.
do $$ declare first jsonb; again jsonb; begin
  select jsonb_agg(to_jsonb(s) order by s.user_id,s.day,s.block) into first from public.luke_scores_cached('ls-test') s;
  assert first=(select jsonb_agg(to_jsonb(s) order by s.user_id,s.day,s.block) from public.luke_scores('ls-test') s),'Cached scores equal fresh scores';
  assert exists(select 1 from public.luke_score_cache where calendar_id='ls-test'),'Scores are cached';
  update public.luke_score_cache set data='[{"user_id":"a9100000-0000-4000-8000-000000000002","day":1,"block":"marker","points":7,"done":true,"failed":false,"seconds":null,"provisional":false}]' where calendar_id='ls-test';
  select jsonb_agg(to_jsonb(s)) into again from public.luke_scores_cached('ls-test') s;
  assert again->0->>'block'='marker','A fresh cache is reused';
  update public.luke_score_cache set computed_at=clock_timestamp()-interval '1 minute' where calendar_id='ls-test';
  assert not exists(select 1 from public.luke_scores_cached('ls-test') s where s.block='marker'),'An old cache is computed again';
  perform set_config('luke.score_cache_seconds','0',true);
  update public.luke_score_cache set data='[]' where calendar_id='ls-test';
  assert exists(select 1 from public.luke_scores_cached('ls-test')),'Turning the cache off always computes';
end $$;
-- Personlisten bruker mellomlagringen og kan kalles av deltakere (ikke lenger «stable»).
do $$ begin
  assert (select provolatile from pg_proc where oid='public.get_luke_participants(text)'::regprocedure)='v','Participants may write the cache';
  assert not has_function_privilege('authenticated','public.luke_scores_cached(text)','EXECUTE'),'The cache function is internal';
end $$;
-- Reaksjonstid: et målt resultat kan sendes på nytt lenge etter start (før: 15 minutter).
insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values('ls-test','a9100000-0000-4000-8000-000000000002',1,'game:reaction',now()-interval '1 hour');
set local role authenticated;
select set_config('request.jwt.claim.sub','a9100000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.submit_luke_entry('ls-test',1,'reaction','{"correct":true,"ms":420}');
  assert r->'entries'->'reaction'->'value'->>'ok'='true','A resent reaction after an hour is accepted';
  assert r->'entries'->'reaction'->'value'->>'ms'='420','The measured time is kept';
end $$;
reset role;
select 'Load safety: scores are cached for the participant list, and resent reaction results are accepted' as result;
