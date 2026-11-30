begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('aa000000-0000-4000-8000-000000000001','ct-owner@example.invalid',now()),('aa000000-0000-4000-8000-000000000002','ct-a@example.invalid',now()),
 ('aa000000-0000-4000-8000-000000000003','ct-b@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ct-test','aa000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('collect'),'collect',jsonb_build_object('boxes',20,'maxScore',100)),
  jsonb_build_object('day',2,'kind','message','title','','body','','contentOrder',jsonb_build_array('collect'),'collect',jsonb_build_object('boxes',13,'maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('ct-test','aa000000-0000-4000-8000-000000000002'),('ct-test','aa000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa000000-0000-4000-8000-000000000002',true);
do $$ declare ok boolean:=false; r jsonb; begin
  begin perform public.submit_luke_entry('ct-test',1,'collect','{"box":92}'); exception when others then ok:=true; end;
  assert ok,'92 is not one of 20 boxes';
  r:=public.submit_luke_entry('ct-test',1,'collect','{"box":95}');
  assert (r->'entries'->'collect'->'value'->>'box')::integer=95,'95 is one of 20 boxes';
  ok:=false; begin perform public.submit_luke_entry('ct-test',2,'collect','{"box":95}'); exception when others then ok:=true; end;
  assert ok,'95 is not one of 13 boxes';
  r:=public.submit_luke_entry('ct-test',2,'collect','{"box":85}');
  assert (r->'entries'->'collect'->'value'->>'box')::integer=85,'85 is one of 13 boxes';
end $$;
reset role;
rollback;
select 'Collect: up to 20 boxes, values rounded to 5 above 10 boxes' as result;
