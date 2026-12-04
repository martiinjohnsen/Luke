begin;
insert into auth.users(id,email,email_confirmed_at) select ('af000000-0000-4000-8000-00000000000'||g)::uuid,'tp'||g||'@example.invalid',now() from generate_series(1,5) g;
insert into public.luke_calendars(id,owner_id,document,created_at) values ('tp-test','af000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"message","title":"","body":"","number":{"maxScore":100},"either":{"question":"q","a":"A","b":"B","maxScore":100},"teams":{"count":2,"prizes":[20,0]}}]}'::jsonb,'2020-11-01');
insert into public.luke_members(calendar_id,user_id,joined_at) select 'tp-test',('af000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,5) g;
-- 2 gjorde bare velg et tall, 3 og 5 gjorde begge, 4 gjorde ingenting.
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
 ('tp-test','af000000-0000-4000-8000-000000000002',1,'number','{"number":1}','2020-12-01 12:00+01'),
 ('tp-test','af000000-0000-4000-8000-000000000003',1,'number','{"number":2}','2020-12-01 12:00+01'),
 ('tp-test','af000000-0000-4000-8000-000000000003',1,'either','{"choice":"a"}','2020-12-01 12:00+01'),
 ('tp-test','af000000-0000-4000-8000-000000000005',1,'number','{"number":3}','2020-12-01 12:00+01'),
 ('tp-test','af000000-0000-4000-8000-000000000005',1,'either','{"choice":"b"}','2020-12-01 12:00+01');
create temp table tp as select (x->>'id')::uuid id,(x->>'points')::integer points,(x->>'done')::boolean done
  from jsonb_array_elements((select public.get_luke_teams('tp-test',1) from (select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true)) s)->'members') x;
do $$ begin
  assert (select done from tp where id='af000000-0000-4000-8000-000000000002'),'Doing part of the day counts with own points';
  assert (select points from tp where id='af000000-0000-4000-8000-000000000002')=(select points from public.luke_scores('tp-test',1) where user_id='af000000-0000-4000-8000-000000000002' and block='number'),'Own points are used';
  assert (select not done from tp where id='af000000-0000-4000-8000-000000000004'),'Doing nothing counts as the average';
  assert (select points from public.luke_scores('tp-test',1) where user_id='af000000-0000-4000-8000-000000000004' and block='teams')=0,'Nothing done gives no prize';
end $$;
rollback;
select 'Team partial: doing part of the day counts with own points, doing nothing counts as the team average' as result;
