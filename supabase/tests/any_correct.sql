begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('c2000000-0000-4000-8000-000000000001','ac-owner@example.invalid',now()),('c2000000-0000-4000-8000-000000000002','ac-a@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ac-test','c2000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
    'questions',jsonb_build_array(
      jsonb_build_object('title','Ett holder','options',jsonb_build_array('a','b','c'),'answerIndex',0,'correctAnswers',jsonb_build_array(0,2),'anyCorrect',true,'explanation',''),
      jsonb_build_object('title','Alle','options',jsonb_build_array('a','b','c'),'answerIndex',0,'correctAnswers',jsonb_build_array(0,2),'explanation',''))))));
insert into public.luke_members(calendar_id,user_id) values('ac-test','c2000000-0000-4000-8000-000000000002');
do $$ declare d jsonb; begin
  select document->'doors'->0 into d from public.luke_calendars where id='ac-test';
  assert (public.luke_safe_question(d->'questions'->0,'k'::text)->'remote'->>'multiple')::boolean=false,'Any-correct question is single choice';
  assert (public.luke_safe_question(d->'questions'->1,'k'::text)->'remote'->>'multiple')::boolean=true,'All-correct question is multiple choice';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','c2000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; d jsonb; begin
  select document->'doors'->0 into d from public.luke_calendars where id='ac-test';
  r:=public.submit_luke_answer('ac-test',1,0,'{"answers":[2]}');
  assert (r->'attempt'->'result'->>'correct')::boolean,'One of the correct answers is enough';
  r:=public.submit_luke_answer('ac-test',1,1,'{"answers":[2]}');
  assert not (r->'attempt'->'result'->>'correct')::boolean,'Without the switch all correct answers are needed';
end $$;
reset role;
rollback;
select 'Any correct: one of several correct answers is enough when the owner allows it' as result;
