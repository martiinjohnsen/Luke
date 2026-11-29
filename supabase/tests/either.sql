begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a7000000-0000-4000-8000-000000000001','ei-owner@example.invalid',now()),('a7000000-0000-4000-8000-000000000002','ei-a@example.invalid',now()),
 ('a7000000-0000-4000-8000-000000000003','ei-b@example.invalid',now()),('a7000000-0000-4000-8000-000000000004','ei-c@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ei-test','a7000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('either'),
    'either',jsonb_build_object('question','Gløgg eller kakao?','a','Gløgg','b','Kakao','maxScore',60)))));
insert into public.luke_members(calendar_id,user_id) values('ei-test','a7000000-0000-4000-8000-000000000002'),('ei-test','a7000000-0000-4000-8000-000000000003'),('ei-test','a7000000-0000-4000-8000-000000000004');
insert into public.luke_entries(calendar_id,user_id,day,block,value) values
  ('ei-test','a7000000-0000-4000-8000-000000000002',1,'either','{"choice":"a"}'),
  ('ei-test','a7000000-0000-4000-8000-000000000003',1,'either','{"choice":"b"}'),
  ('ei-test','a7000000-0000-4000-8000-000000000004',1,'either','{"choice":"b"}');
do $$ begin
  assert (select points from public.luke_scores('ei-test') where user_id='a7000000-0000-4000-8000-000000000002' and block='either')=60,'Minority gets the points';
  assert (select points from public.luke_scores('ei-test') where user_id='a7000000-0000-4000-8000-000000000003' and block='either')=0,'Majority gets nothing';
  assert not (select provisional from public.luke_scores('ei-test') where user_id='a7000000-0000-4000-8000-000000000003' and block='either'),'Final after the day';
end $$;
delete from public.luke_entries where user_id='a7000000-0000-4000-8000-000000000004';
do $$ begin
  assert (select points from public.luke_scores('ei-test') where user_id='a7000000-0000-4000-8000-000000000003' and block='either')=30,'A tie gives half to everyone';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a7000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; ok boolean:=false; begin
  r:=public.get_luke_entries('ei-test',1);
  assert (r->'either'->>'a')::integer=1 and (r->'either'->>'b')::integer=1,'Distribution shown after the day';
end $$;
select set_config('request.jwt.claim.sub','a7000000-0000-4000-8000-000000000004',true);
do $$ declare ok boolean:=false; begin
  begin perform public.submit_luke_entry('ei-test',1,'either','{"choice":"a"}'); exception when insufficient_privilege then ok:=true; end;
  assert ok,'Too late after the day';
end $$;
reset role;
rollback;
select 'Either/or: minority wins, tie halves, distribution after the day, late picks rejected' as result;
