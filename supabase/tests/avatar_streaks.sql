begin;
insert into auth.users(id,email) values
 ('fa000000-0000-4000-8000-000000000001','avatar-owner@example.invalid'),
 ('fa000000-0000-4000-8000-000000000002','avatar-player@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('avatar-streak-test','fa000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
   'questions',jsonb_build_array(
     jsonb_build_object('title','En','options',jsonb_build_array('A','B'),'answerIndex',0),
     jsonb_build_object('title','To','options',jsonb_build_array('A','B'),'answerIndex',0),
     jsonb_build_object('title','Tre','options',jsonb_build_array('A','B'),'answerIndex',0),
     jsonb_build_object('title','Fire','options',jsonb_build_array('A','B'),'answerIndex',0),
     jsonb_build_object('title','Fem','options',jsonb_build_array('A','B'),'answerIndex',0)
 )))));
insert into public.luke_members(calendar_id,user_id) values('avatar-streak-test','fa000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000002',true);
select public.set_luke_avatar('{"character":"snowman","sweater":"stars","color":"forest","scarf":"ice","glasses":"round","hat":"beanie"}'::jsonb);
select public.submit_luke_answer('avatar-streak-test',1,0,'{"answers":[0]}'::jsonb);
select public.submit_luke_answer('avatar-streak-test',1,1,'{"answers":[0]}'::jsonb);
select public.submit_luke_answer('avatar-streak-test',1,2,'{"answers":[1]}'::jsonb);
select public.submit_luke_answer('avatar-streak-test',1,3,'{"answers":[0]}'::jsonb);
do $$ declare person jsonb; begin
  person:=public.get_luke_participants('avatar-streak-test')->'participants'->0;
  assert person->>'streak'='1','Unanswered future questions must not break current streak';
  assert person->>'bestStreak'='2','Longest streak must count consecutive correct answers';
  assert person->'avatar'->>'character'='snowman','Saved avatar must be visible to participants';
  assert person->'summary'->>'total'='5','Question total must follow the calendar';
  assert person->'summary'->>'answered'='4','Answer total must follow saved answers';
  assert (person->'summary'->>'points')::numeric=3,'Points must follow saved scores';
end $$;
reset role;
rollback;
select 'Avatar visibility, correct streaks and calendar quiz totals OK' as result;
