begin;
insert into auth.users(id,email) values
 ('ee000000-0000-4000-8000-000000000001','fixed-owner@example.invalid'),
 ('ee000000-0000-4000-8000-000000000002','fixed-player@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('fixed-penalty-test','ee000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
   'questions',jsonb_build_array(
     jsonb_build_object('title','Alle eller ingen','options',jsonb_build_array('A','B','C','D'),
       'answerIndex',0,'correctAnswers',jsonb_build_array(0,1,2),'explanation','','points',5,'penalty',true),
     jsonb_build_object('title','Delpoeng','options',jsonb_build_array('A','B','C','D'),
       'answerIndex',0,'correctAnswers',jsonb_build_array(0,1,2),'explanation','','points',5,'penalty',true,'partialCredit',true)
 )))));
insert into public.luke_members(calendar_id,user_id) values('fixed-penalty-test','ee000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','ee000000-0000-4000-8000-000000000002',true);
do $$ declare first_answer jsonb; second_answer jsonb; begin
  first_answer:=public.submit_luke_answer('fixed-penalty-test',1,0,'{"answers":[3]}'::jsonb);
  assert (first_answer->'attempt'->'result'->>'score')::numeric=-1,'Wrong answer should cost exactly one point';
  second_answer:=public.submit_luke_answer('fixed-penalty-test',1,1,'{"answers":[0,1,3]}'::jsonb);
  assert (second_answer->'attempt'->'result'->>'score')::numeric=2.33,'Each wrong choice should cost exactly one point';
end $$;
reset role;
rollback;
select 'Fixed one-point penalties and partial credit OK' as result;
