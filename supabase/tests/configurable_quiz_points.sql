begin;
insert into auth.users(id,email) values
 ('ef000000-0000-4000-8000-000000000001','config-owner@example.invalid'),
 ('ef000000-0000-4000-8000-000000000002','config-player@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('config-points-test','ef000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
   'questions',jsonb_build_array(
     jsonb_build_object('title','Null poeng','options',jsonb_build_array('A','B'),'answerIndex',0,'points',0,'penalty',5),
     jsonb_build_object('title','Delpoeng','options',jsonb_build_array('A','B','C','D'),
       'answerIndex',0,'correctAnswers',jsonb_build_array(0,1,2),'points',5,'penalty',2,'partialCredit',true),
     jsonb_build_object('title','Gammel minus','options',jsonb_build_array('A','B'),'answerIndex',0,'points',3,'penalty',true),
     jsonb_build_object('title','Fem minus','options',jsonb_build_array('A','B'),'answerIndex',0,'points',0,'penalty',5)
 )))));
insert into public.luke_members(calendar_id,user_id) values('config-points-test','ef000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','ef000000-0000-4000-8000-000000000002',true);
do $$ declare answer jsonb; begin
  answer:=public.submit_luke_answer('config-points-test',1,0,'{"answers":[0]}'::jsonb);
  assert (answer->'attempt'->'result'->>'score')::numeric=0,'Correct answer can give zero';
  answer:=public.submit_luke_answer('config-points-test',1,1,'{"answers":[0,1,3]}'::jsonb);
  assert (answer->'attempt'->'result'->>'score')::numeric=1.33,'Partial score subtracts configured penalty';
  answer:=public.submit_luke_answer('config-points-test',1,2,'{"answers":[1]}'::jsonb);
  assert (answer->'attempt'->'result'->>'score')::numeric=-1,'Legacy boolean penalty remains one';
  answer:=public.submit_luke_answer('config-points-test',1,3,'{"answers":[1]}'::jsonb);
  assert (answer->'attempt'->'result'->>'score')::numeric=-5,'Wrong answer costs configured five';
end $$;
reset role;
rollback;
select 'Configurable zero-to-five quiz points and legacy penalty OK' as result;
