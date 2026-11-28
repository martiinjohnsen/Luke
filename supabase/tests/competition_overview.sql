begin;
insert into auth.users(id,email) values
 ('ef000000-0000-4000-8000-000000000021','comp-owner@example.invalid'),
 ('ef000000-0000-4000-8000-000000000022','comp-early@example.invalid'),
 ('ef000000-0000-4000-8000-000000000023','comp-late@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('competition-test','ef000000-0000-4000-8000-000000000021',jsonb_build_object('year',2020,'doors',jsonb_build_array(
   jsonb_build_object('day',1,'kind','message','title','','body',''),
   jsonb_build_object('day',24,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
     'questions',jsonb_build_array(jsonb_build_object('title','Siste','options',jsonb_build_array('A','B'),'answerIndex',0,'explanation',''))))));
insert into public.luke_members(calendar_id,user_id) values
 ('competition-test','ef000000-0000-4000-8000-000000000022'),('competition-test','ef000000-0000-4000-8000-000000000023');
-- An older progress row without opening times stays valid.
insert into public.luke_progress(calendar_id,user_id,opened) values('competition-test','ef000000-0000-4000-8000-000000000023',array[1]);
set local role authenticated;
select set_config('request.jwt.claim.sub','ef000000-0000-4000-8000-000000000022',true);
select public.open_luke_door('competition-test',1);
select public.open_luke_door('competition-test',1);
select public.submit_luke_answer('competition-test',24,0,'{"answers":[0]}'::jsonb);
do $$ declare r jsonb; me jsonb; other jsonb; begin
  r:=public.get_luke_participants('competition-test');
  assert (r->>'todayCompetition')::boolean,'Day 24 has a competition';
  select value into me from jsonb_array_elements(r->'participants') where (value->>'self')::boolean;
  select value into other from jsonb_array_elements(r->'participants') where not (value->>'self')::boolean;
  assert me->>'openDelay' is not null,'First opening time is recorded';
  assert (me->>'todayDone')::boolean,'Answered today counts as done';
  assert other->>'openDelay' is null,'Old progress without times has no average';
  assert not (other->>'todayDone')::boolean,'Unanswered is not done';
  assert me->'answers' is null,'Recipients never get answers';
end $$;
reset role;
do $$ begin
  assert (select jsonb_typeof(opened_at->'1') from public.luke_progress where calendar_id='competition-test' and user_id='ef000000-0000-4000-8000-000000000022')='string','Opening time stored once';
  assert (select opened_at from public.luke_progress where calendar_id='competition-test' and user_id='ef000000-0000-4000-8000-000000000023')='{}'::jsonb,'Existing rows get an empty map';
end $$;
rollback;
select 'Opening times, morning-bird averages and today completion OK' as result;
