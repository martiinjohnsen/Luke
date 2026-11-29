begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('b1000000-0000-4000-8000-000000000001','np-owner@example.invalid',now()),('b1000000-0000-4000-8000-000000000002','np-a@example.invalid',now()),
 ('b1000000-0000-4000-8000-000000000003','np-b@example.invalid',now()),('b1000000-0000-4000-8000-000000000004','np-c@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('np-test','b1000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('number','challenge'),'number',jsonb_build_object('prompt','Velg'),'challenge',jsonb_build_object('title','Syng','body','')))));
insert into public.luke_members(calendar_id,user_id) values('np-test','b1000000-0000-4000-8000-000000000002'),('np-test','b1000000-0000-4000-8000-000000000003'),('np-test','b1000000-0000-4000-8000-000000000004');
set local role authenticated;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  perform public.submit_luke_entry('np-test',1,'number','{"number":2}');
  r:=public.submit_luke_entry('np-test',1,'challenge','{"text":"Første"}');
  r:=public.submit_luke_entry('np-test',1,'challenge','{"text":"Endret"}');
  assert r->'entries'->'challenge'->'value'->>'text'='Første','Challenge cannot be changed after sending';
end $$;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000003',true);
do $$ begin perform public.submit_luke_entry('np-test',1,'number','{"number":2}'); end $$;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000004',true);
do $$ declare r jsonb; begin
  r:=public.submit_luke_entry('np-test',1,'number','{"number":4}');
  assert (r->'entries'->'number'->'points')::numeric=67,'One of three picks gives 100-33';
end $$;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000002',true);
do $$ begin assert (public.get_luke_entries('np-test',1)->'entries'->'number'->'points')::numeric=33,'Two of three picks gives 100-67'; end $$;
reset role;
rollback;
select 'Number points follow the inverse share, ties split 100, challenges are locked after sending' as result;
