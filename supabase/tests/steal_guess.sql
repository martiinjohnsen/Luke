begin;
insert into auth.users(id,email,email_confirmed_at) select ('af000000-0000-4000-8000-00000000000'||g)::uuid,'sg'||g||'@example.invalid',now() from generate_series(1,7) g;
insert into public.luke_calendars(id,owner_id,document) values ('sg-test','af000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"message","title":"","body":"","steal":{"maxScore":90}}]}'::jsonb);
insert into public.luke_members(calendar_id,user_id,joined_at) select 'sg-test',('af000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,7) g;
-- 2 gjetter mot 3 som stjeler; 4 gjetter mot 5 som deler; 6 og 7 gjetter begge.
insert into public.luke_pair_overrides(calendar_id,day,block,user_id,partner) values
 ('sg-test',1,'steal','af000000-0000-4000-8000-000000000002','af000000-0000-4000-8000-000000000003'),
 ('sg-test',1,'steal','af000000-0000-4000-8000-000000000003','af000000-0000-4000-8000-000000000002'),
 ('sg-test',1,'steal','af000000-0000-4000-8000-000000000004','af000000-0000-4000-8000-000000000005'),
 ('sg-test',1,'steal','af000000-0000-4000-8000-000000000005','af000000-0000-4000-8000-000000000004'),
 ('sg-test',1,'steal','af000000-0000-4000-8000-000000000006','af000000-0000-4000-8000-000000000007'),
 ('sg-test',1,'steal','af000000-0000-4000-8000-000000000007','af000000-0000-4000-8000-000000000006');
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
 ('sg-test','af000000-0000-4000-8000-000000000002',1,'steal','{"choice":"guess"}','2020-12-01 08:00+00'),
 ('sg-test','af000000-0000-4000-8000-000000000003',1,'steal','{"choice":"steal"}','2020-12-01 08:00+00'),
 ('sg-test','af000000-0000-4000-8000-000000000004',1,'steal','{"choice":"guess"}','2020-12-01 08:00+00'),
 ('sg-test','af000000-0000-4000-8000-000000000005',1,'steal','{"choice":"share"}','2020-12-01 08:00+00'),
 ('sg-test','af000000-0000-4000-8000-000000000006',1,'steal','{"choice":"guess"}','2020-12-01 08:00+00'),
 ('sg-test','af000000-0000-4000-8000-000000000007',1,'steal','{"choice":"guess"}','2020-12-01 08:00+00');
create temp table sg as select user_id,points from public.luke_score_rows('sg-test',1) where block='steal';
do $$ begin
  assert (select points from sg where user_id='af000000-0000-4000-8000-000000000002')=30,'A right guess gets a third of the pot';
  assert (select points from sg where user_id='af000000-0000-4000-8000-000000000003')=0,'The thief who was guessed gets nothing';
  assert (select points from sg where user_id='af000000-0000-4000-8000-000000000004')=0,'A wrong guess gets nothing';
  assert (select points from sg where user_id='af000000-0000-4000-8000-000000000005')=45,'Sharing against a guess gets half the pot';
  assert (select points from sg where user_id='af000000-0000-4000-8000-000000000006')=0 and (select points from sg where user_id='af000000-0000-4000-8000-000000000007')=0,'Two guesses give nothing';
end $$;
rollback;
select 'Steal guess: a right guess takes a third, the sharer keeps half, wrong or double guesses get nothing' as result;
