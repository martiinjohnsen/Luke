begin;
insert into auth.users(id,email,email_confirmed_at) select ('ac000000-0000-4000-8000-00000000000'||g)::uuid,'ol'||g||'@example.invalid',now() from generate_series(1,5) g;
insert into public.luke_calendars(id,owner_id,document) values ('ol-test','ac000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"message","title":"","body":"","steal":{"maxScore":90},"either":{"question":"","a":"A","b":"B","maxScore":100}}]}'::jsonb);
insert into public.luke_members(calendar_id,user_id,joined_at) select 'ol-test',('ac000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,5) g;
insert into public.luke_pair_overrides(calendar_id,day,block,user_id,partner) values
 ('ol-test',1,'steal','ac000000-0000-4000-8000-000000000002','ac000000-0000-4000-8000-000000000003'),
 ('ol-test',1,'steal','ac000000-0000-4000-8000-000000000003','ac000000-0000-4000-8000-000000000002');
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
 ('ol-test','ac000000-0000-4000-8000-000000000002',1,'steal','{"choice":"steal"}','2020-12-01 08:00+00'),
 ('ol-test','ac000000-0000-4000-8000-000000000003',1,'steal','{"choice":"share"}','2020-12-01 08:00+00'),
 ('ol-test','ac000000-0000-4000-8000-000000000002',1,'either','{"choice":"a"}','2020-12-01 08:00+00'),
 ('ol-test','ac000000-0000-4000-8000-000000000003',1,'either','{"choice":"b"}','2020-12-01 08:00+00'),
 ('ol-test','ac000000-0000-4000-8000-000000000004',1,'either','{"choice":"b"}','2020-12-01 08:00+00');
set local role authenticated;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000001',true);
create temp table ol as select x from jsonb_array_elements(public.get_luke_owner_live('ol-test',1)->'live') x;
create temp table ol_last as select public.get_luke_owner_live('ol-test',1)->'last' l;
do $$ begin
  assert (select (x->>'points')::integer from ol where x->>'block'='steal' and x->>'user'='ac000000-0000-4000-8000-000000000002')=90,'The thief takes the pot';
  assert (select (x->>'points')::integer from ol where x->>'block'='steal' and x->>'user'='ac000000-0000-4000-8000-000000000003')=0,'The sharer gets nothing';
  assert (select x->>'partnerChoice' from ol where x->>'block'='steal' and x->>'user'='ac000000-0000-4000-8000-000000000003')='steal','The partner choice is shown';
  assert (select (x->>'points')::integer from ol where x->>'block'='either' and x->>'user'='ac000000-0000-4000-8000-000000000002')=100,'The rarer choice wins now';
  assert (select l ? 'ac000000-0000-4000-8000-000000000004' from ol_last),'The last activity of the day is listed';
  assert (select (x->>'points')::integer from ol where x->>'block'='either' and x->>'user'='ac000000-0000-4000-8000-000000000003')=0,'The common choice gets nothing';
end $$;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000002',true);
do $$ begin
  begin perform public.get_luke_owner_live('ol-test',1); raise exception 'not blocked';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'Owner live: the owner sees steal and either results as if the day were over, members cannot' as result;
