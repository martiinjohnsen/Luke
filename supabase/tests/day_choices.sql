begin;
insert into auth.users(id,email,email_confirmed_at) select ('ad000000-0000-4000-8000-00000000000'||g)::uuid,'dc'||g||'@example.invalid',now() from generate_series(1,4) g;
insert into public.luke_calendars(id,owner_id,document) values ('dc-test','ad000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"message","title":"","body":"","steal":{"maxScore":90},"number":{"prompt":"x"}}]}'::jsonb);
insert into public.luke_members(calendar_id,user_id,joined_at) select 'dc-test',('ad000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,4) g;
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
 ('dc-test','ad000000-0000-4000-8000-000000000002',1,'steal','{"choice":"steal"}','2020-12-01 08:00+00'),
 ('dc-test','ad000000-0000-4000-8000-000000000002',1,'number','{"number":3}','2020-12-01 08:00+00'),
 ('dc-test','ad000000-0000-4000-8000-000000000003',1,'number','{"number":3}','2020-12-01 08:00+00');
set local role authenticated;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000003',true);
create temp table dc as select x from jsonb_array_elements(public.get_luke_day_choices('dc-test',1)) x;
do $$ begin
  assert (select count(*) from dc where x->>'block'='number')=2,'Both number picks are listed';
  assert (select bool_and(x ? 'at') from dc),'Each pick has its time field';
  assert (select count(*) from dc where x->>'block'='steal')=1,'The steal choice is listed';
  assert (select bool_or((x->'person'->>'self')::boolean) from dc where x->>'block'='number'),'The viewer is marked';
  assert (select x->'person'->>'id' from dc where x->>'block'='steal')=md5('dc-test:ad000000-0000-4000-8000-000000000002'),'Members see hashed ids';
end $$;
rollback;
select 'Day choices: members see everyone''s picks for a finished day with hashed ids' as result;
