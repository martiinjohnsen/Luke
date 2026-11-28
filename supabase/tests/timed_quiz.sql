begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('ad000000-0000-4000-8000-000000000001','timed-owner@example.invalid',now()),
 ('ad000000-0000-4000-8000-000000000002','timed-player@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values
 ('timed-test','ad000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz','quiz:2'),
   'questions',jsonb_build_array(jsonb_build_object('title','Vanlig','options',jsonb_build_array('A','B'),'answerIndex',0,'explanation','')),
   'extra',jsonb_build_object('quiz:2',jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
     'questions',jsonb_build_array(
       jsonb_build_object('title','Hemmelig spørsmål','options',jsonb_build_array('Riktig','Feil'),'answerIndex',0,'explanation','','points',2,'timeLimit',60,'timedGroup','quiz:2'),
       jsonb_build_object('title','Andre hemmelige','options',jsonb_build_array('Riktig','Feil'),'answerIndex',0,'explanation','','points',2,'timeLimit',60,'timedGroup','quiz:2'))))
 ))));
insert into public.luke_members(calendar_id,user_id) values('timed-test','ad000000-0000-4000-8000-000000000002');
do $$ declare doc jsonb; begin
  doc:=public.luke_public_document((select document from public.luke_calendars where id='timed-test'),'timed-test');
  assert doc->'doors'->0->'questions'->0->>'title'='Vanlig','Normal questions are unchanged';
  assert position('Hemmelig' in (doc->'doors'->0)::text)=0,'Timed questions are hidden before start';
  assert (doc->'doors'->0->'extra'->'quiz:2'->'questions'->0->>'masked')::boolean,'Placeholder is marked';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  begin perform public.submit_luke_answer('timed-test',1,1,'{"answers":[0]}'::jsonb); raise exception 'answered before start';
  exception when others then if sqlerrm='answered before start' then raise; end if; end;
  r:=public.start_luke_timed_quiz('timed-test',1,'quiz:2');
  assert jsonb_array_length(r->'questions')=2,'Start returns the group';
  assert r->'questions'->0->'question'->>'title'='Hemmelig spørsmål','Start reveals the question';
  assert (r->'questions'->0->>'index')::integer=1,'Index matches the server order';
  assert (r->>'seconds')::integer=60,'Limit is returned';
  assert r->'questions'->0->'question'->'correctAnswers' is null,'No answers revealed';
  r:=public.submit_luke_answer('timed-test',1,1,'{"answers":[0]}'::jsonb);
  assert (r->'attempt'->'result'->>'score')::numeric>2,'Fast correct answer gets a speed bonus';
  assert (r->'attempt'->'result'->>'seconds') is not null,'Time used is stored';
end $$;
reset role;
update public.luke_timed_starts set started_at=now()-interval '5 minutes' where calendar_id='timed-test';
set local role authenticated;
do $$ begin
  begin perform public.submit_luke_answer('timed-test',1,2,'{"answers":[0]}'::jsonb); raise exception 'late answer accepted';
  exception when others then if sqlerrm='late answer accepted' then raise; end if; end;
  assert (public.submit_luke_answer('timed-test',1,0,'{"answers":[0]}'::jsonb)->'attempt'->'result'->>'score')::numeric=1,'Normal question unaffected';
end $$;
reset role;
rollback;
select 'Timed quiz hides questions, enforces the limit and rewards speed' as result;
