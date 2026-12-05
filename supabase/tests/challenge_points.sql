begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('c5000000-0000-4000-8000-000000000001','cp-owner@example.invalid',now()),
 ('c5000000-0000-4000-8000-000000000002','cp-a@example.invalid',now()),
 ('c5000000-0000-4000-8000-000000000003','cp-b@example.invalid',now()),
 ('c5000000-0000-4000-8000-000000000004','cp-c@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values
 ('cp-test','c5000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
   jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('challenge'),
     'challenge',jsonb_build_object('title','Bygg en snømann','body','','maxScore',30)))));
insert into public.luke_members(calendar_id,user_id) values('cp-test','c5000000-0000-4000-8000-000000000002'),('cp-test','c5000000-0000-4000-8000-000000000003'),('cp-test','c5000000-0000-4000-8000-000000000004');
set local role authenticated;
select set_config('request.jwt.claim.sub','c5000000-0000-4000-8000-000000000002',true);
select public.submit_luke_entry('cp-test',1,'challenge','{"text":"A"}');
select set_config('request.jwt.claim.sub','c5000000-0000-4000-8000-000000000003',true);
select public.submit_luke_entry('cp-test',1,'challenge','{"text":"B"}');
do $$ begin
  begin perform public.score_luke_entry('cp-test',1,'c5000000-0000-4000-8000-000000000002',30); raise exception 'recipient scored';
  exception when others then if sqlerrm='recipient scored' then raise; end if; end;
  begin perform public.order_luke_entries('cp-test',1,array['c5000000-0000-4000-8000-000000000003']::uuid[]); raise exception 'recipient ordered';
  exception when others then if sqlerrm='recipient ordered' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','c5000000-0000-4000-8000-000000000004',true);
select public.submit_luke_entry('cp-test',1,'challenge','{"text":"C"}');
select set_config('request.jwt.claim.sub','c5000000-0000-4000-8000-000000000001',true);
do $$ declare p jsonb; pts jsonb; begin
  p:=public.get_luke_participants('cp-test');
  assert (select count(*) from jsonb_array_elements(p->'participants') x, jsonb_array_elements(x->'entries') e where e->>'block'='challenge' and not (e->>'seen')::boolean)=3,'New submissions are unseen';
  perform public.see_luke_entries('cp-test',1,array['c5000000-0000-4000-8000-000000000002']::uuid[]);
  p:=public.get_luke_participants('cp-test');
  assert (select count(*) from jsonb_array_elements(p->'participants') x, jsonb_array_elements(x->'entries') e where e->>'block'='challenge' and not (e->>'seen')::boolean)=2,'Seen submissions are no longer new';
  -- Rangering: C, A, B.
  perform public.order_luke_entries('cp-test',1,array['c5000000-0000-4000-8000-000000000004','c5000000-0000-4000-8000-000000000002','c5000000-0000-4000-8000-000000000003']::uuid[]);
  p:=public.get_luke_participants('cp-test');
  select jsonb_object_agg(x->>'id',(x->'summary'->>'points')::numeric) into pts from jsonb_array_elements(p->'participants') x;
  assert (pts->>'c5000000-0000-4000-8000-000000000004')::numeric=30,'First place gets max';
  assert (pts->>'c5000000-0000-4000-8000-000000000003')::numeric=3,'Last place gets 10 percent';
  assert (pts->>'c5000000-0000-4000-8000-000000000002')::numeric between 10 and 20,'Middle place is in between';
  -- Egne poeng går foran plasseringen.
  perform public.score_luke_entry('cp-test',1,'c5000000-0000-4000-8000-000000000003',25);
  begin perform public.score_luke_entry('cp-test',1,'c5000000-0000-4000-8000-000000000003',31); raise exception 'too many points';
  exception when others then if sqlerrm='too many points' then raise; end if; end;
  p:=public.get_luke_participants('cp-test');
  select jsonb_object_agg(x->>'id',(x->'summary'->>'points')::numeric) into pts from jsonb_array_elements(p->'participants') x;
  assert (pts->>'c5000000-0000-4000-8000-000000000003')::numeric=25,'Own points override the rank';
  -- Uten plassering og uten poeng: 0.
  perform public.order_luke_entries('cp-test',1,array[]::uuid[]);
  perform public.score_luke_entry('cp-test',1,'c5000000-0000-4000-8000-000000000003',null);
  p:=public.get_luke_participants('cp-test');
  assert (select coalesce(sum((x->'summary'->>'points')::numeric),0) from jsonb_array_elements(p->'participants') x)=0,'Cleared ranks and points give 0';
end $$;
select set_config('request.jwt.claim.sub','c5000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.get_luke_entries('cp-test',1);
  assert (r->'entries'->'challenge'->>'scored')='false','Recipient sees that no points are given yet';
end $$;
reset role;
rollback;
select 'Challenge submissions can be ordered, given own points and marked as seen' as result;
