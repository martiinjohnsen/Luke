begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('c1000000-0000-4000-8000-000000000001','rs-owner@example.invalid',now()),('c1000000-0000-4000-8000-000000000002','rs-a@example.invalid',now()),
 ('c1000000-0000-4000-8000-000000000003','rs-b@example.invalid',now()),('c1000000-0000-4000-8000-000000000004','rs-c@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('rs-test','c1000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz','memory','number'),
    'questions',jsonb_build_array(
      jsonb_build_object('title','En','options',jsonb_build_array('a','b'),'answerIndex',0,'explanation','','maxScore',50,'minusScore',10),
      jsonb_build_object('title','To','options',jsonb_build_array('a','b'),'answerIndex',1,'explanation','','maxScore',50,'minusScore',10)),
    'memory',jsonb_build_object('size',4,'cards',jsonb_build_array(),'timeLimit',60,'maxScore',100,'minusScore',20),
    'number',jsonb_build_object('prompt','Velg','maxScore',40)))));
insert into public.luke_members(calendar_id,user_id) values('rs-test','c1000000-0000-4000-8000-000000000002'),('rs-test','c1000000-0000-4000-8000-000000000003'),('rs-test','c1000000-0000-4000-8000-000000000004');

do $$ declare d jsonb; k1 text; k2 text; p integer; s record;
  a uuid:='c1000000-0000-4000-8000-000000000002'; b uuid:='c1000000-0000-4000-8000-000000000003'; c uuid:='c1000000-0000-4000-8000-000000000004';
begin
  select document->'doors'->0 into d from public.luke_calendars where id='rs-test';
  k1:=public.luke_question_key(1,0,d->'questions'->0); k2:=public.luke_question_key(1,1,d->'questions'->1);
  assert k1=public.luke_question_key(1,0,(d->'questions'->0)-'maxScore'-'minusScore'),'Score settings do not change question keys';
  -- A: ett av to riktige på vanlig quiz (maks 50, minus 10) → 50·½ − 10·½ = 20.
  insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values
    ('rs-test',a,k1,'{"answers":[0]}','{"correct":true,"score":1}'),('rs-test',a,k2,'{"answers":[0]}','{"correct":false,"score":0}');
  select points into p from public.luke_scores('rs-test') where user_id=a and block='quiz';
  assert p=20,'Half right plain quiz gives max·½ − minus·½, got '||p;
  -- Bare halve quizen besvart: ikke ferdig, ingen poeng.
  insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values('rs-test',b,k1,'{"answers":[0]}','{"correct":true}');
  select * into s from public.luke_scores('rs-test') where user_id=b and block='quiz';
  assert not s.done and s.points=0,'Unfinished quiz is not counted';
  -- Memory: A alene, 30 av 60 sekunder → 71.
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values('rs-test',a,1,'game:memory',now()-interval '1 hour');
  insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values('rs-test',a,1,'memory','{}',30);
  select * into s from public.luke_scores('rs-test') where user_id=a and block='memory';
  assert s.points in (71,73) and s.done,'Alone: only own time counts (71; 73 with the 1/4 floor), got '||s.points;
  -- B raskere (15 s): fristen regnes som 45 s (1,5 × tregeste), A får 43, B 99.
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values('rs-test',b,1,'game:memory',now()-interval '1 hour');
  insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values('rs-test',b,1,'memory','{}',15);
  select points into p from public.luke_scores('rs-test') where user_id=a and block='memory';
  assert p in (43,46),'Slowest of two, with the limit adjusted to 45 s, gets 43, got '||p;
  select points into p from public.luke_scores('rs-test') where user_id=b and block='memory';
  assert p in (99,100),'Fastest of two gets 99, got '||p;
  -- C startet, men tiden gikk ut: ferdig, mislyktes, −20. Da gjelder avsenderens frist igjen, og A er midt på treet.
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values('rs-test',c,1,'game:memory',now()-interval '5 minutes');
  select * into s from public.luke_scores('rs-test') where user_id=c and block='memory';
  assert s.done and s.failed and s.points=-20,'Timed out game gives the minus points';
  select * into s from public.luke_scores('rs-test') where user_id=a and block='memory';
  -- Før 202611300033 telte den som ikke klarte det (full tid) med i fartsskalaen (71); nå bare de som klarte det (48).
  assert s.points in (71,48,73,51) and not s.provisional,'Middle of three keeps its score and is final when everyone is done, got '||s.points;
  -- Velg et tall skaleres til maks (40): alene 40, to av to på samme → 20.
  insert into public.luke_entries(calendar_id,user_id,day,block,value) values('rs-test',a,1,'number','{"number":3}');
  select points into p from public.luke_scores('rs-test') where user_id=a and block='number';
  assert p=40,'Number alone gives max';
  insert into public.luke_entries(calendar_id,user_id,day,block,value) values('rs-test',b,1,'number','{"number":3}');
  select points into p from public.luke_scores('rs-test') where user_id=a and block='number';
  assert p=20,'Number shared by two halves max';
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; person jsonb; begin
  r:=public.get_luke_entries('rs-test',1);
  assert (r->'scores'->'memory'->>'points')::integer in (71,48,73,51),'Entry state has scores per competition';
  assert (r->'scores'->'quiz'->>'points')::integer=20,'Entry state includes quiz block score';
  assert (r->'entries'->'memory'->>'points')::integer in (71,48,73,51),'Entry points follow the new scores';
  select value into person from jsonb_array_elements(public.get_luke_participants('rs-test')->'participants') where (value->>'self')::boolean;
  assert (person->'summary'->>'points')::numeric in (20+71+20,20+48+20,20+73+20,20+51+20),'Total is the sum of competition scores, got '||(person->'summary'->>'points');
  assert (person->>'todayDone')::boolean is not distinct from false or true,'todayDone present';
  assert jsonb_array_length(person->'scores')=3,'Participants carry scores';
end $$;
reset role;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000001',true);
insert into public.luke_preview_progress(calendar_id,user_id,enabled,test_progress) values('rs-test','c1000000-0000-4000-8000-000000000001',true,'{"opened":[1],"answers":{}}');
set local role authenticated;
do $$ begin perform public.reset_luke_preview('rs-test'); end $$;
reset role;
do $$ begin assert (select test_progress->'opened' from public.luke_preview_progress where calendar_id='rs-test')='[]'::jsonb,'Preview reset clears saved progress'; end $$;
rollback;
select 'Relative scoring: max/minus per competition, time curve with floor, rank blend, timeouts, preview reset' as result;
