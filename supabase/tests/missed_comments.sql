begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('c3000000-0000-4000-8000-000000000001','mc-owner@example.invalid',now()),('c3000000-0000-4000-8000-000000000002','mc-a@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('mc-test','c3000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
    'questions',jsonb_build_array(
      jsonb_build_object('title','Raskt','options',jsonb_build_array('a','b'),'answerIndex',0,'explanation','Godt forsøk','timeLimit',30,'timedGroup','quiz'))))));
insert into public.luke_members(calendar_id,user_id) values('mc-test','c3000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','c3000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert public.get_luke_missed_comments('mc-test',1,'quiz')='{}'::jsonb,'Nothing before the quiz is started';
  perform public.start_luke_timed_quiz('mc-test',1,'quiz');
  assert public.get_luke_missed_comments('mc-test',1,'quiz')='{}'::jsonb,'Nothing while time is left';
end $$;
reset role;
update public.luke_timed_starts set started_at=now()-interval '5 minutes' where calendar_id='mc-test';
set local role authenticated;
do $$ begin
  assert public.get_luke_missed_comments('mc-test',1,'quiz')->'0'->>'explanation'='Godt forsøk','Comment is shown when time is out';
end $$;
reset role;
rollback;
select 'Missed comments: the owner''s comment is available once the time is out' as result;
