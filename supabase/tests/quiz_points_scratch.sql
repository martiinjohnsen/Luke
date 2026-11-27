begin;
insert into auth.users(id,email) values
 ('df000000-0000-4000-8000-000000000001','points-owner@example.invalid'),
 ('df000000-0000-4000-8000-000000000002','points-player@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('points-test','df000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz','scratch'),
   'scratch',jsonb_build_object('text','Hemmelighet','image',''),
   'questions',jsonb_build_array(jsonb_build_object('title','Velg riktige','options',jsonb_build_array('A','B','C','D'),
     'answerIndex',0,'correctAnswers',jsonb_build_array(0,1,2),'explanation','Bra!',
     'points',3,'penalty',true,'partialCredit',true))
 ))));
insert into public.luke_members(calendar_id,user_id) values('points-test','df000000-0000-4000-8000-000000000002');
do $$ declare q jsonb; safe jsonb; begin
  select document->'doors'->0->'questions'->0 into q from public.luke_calendars where id='points-test';
  assert public.luke_question_key(1,0,q)=public.luke_question_key(1,0,q-'points'-'penalty'-'partialCredit');
  safe:=public.luke_safe_questions(jsonb_build_object('questions',jsonb_build_array(q||jsonb_build_object('explanationImage','luke-media:example'))),'{}',1,0)->0;
  assert not safe ? 'explanationImage','Comment image leaked before answer';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','df000000-0000-4000-8000-000000000002',true);
do $$ declare answer jsonb; summary jsonb; begin
  answer:=public.submit_luke_answer('points-test',1,0,'{"answers":[0,1,3]}'::jsonb);
  assert (answer->'attempt'->'result'->>'score')::numeric=1,'Partial score with penalty is wrong';
  assert answer->'attempt'->'result'->>'correct'='false';
  summary:=public.get_luke_participants('points-test')->'participants'->0->'summary';
  assert (summary->>'points')::numeric=1,'Leaderboard points are wrong';
end $$;
reset role;
rollback;
select 'Quiz points, score privacy, legacy keys and scratch document OK' as result;
