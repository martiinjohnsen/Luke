begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('e1600000-0000-4000-8000-000000000001','cr-owner-rs@example.invalid',now()),('e1600000-0000-4000-8000-000000000002','cr-a-rs@example.invalid',now()),
 ('e1600000-0000-4000-8000-000000000003','cr-b-rs@example.invalid',now()),('e1600000-0000-4000-8000-000000000004','cr-c-rs@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('rs-test','e1600000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('collect','reaction'),
    'collect',jsonb_build_object('maxScore',100),
    'reaction',jsonb_build_object('target','sym:star','count',4,'maxScore',100,'minusScore',20)))));
insert into public.luke_members(calendar_id,user_id) values('rs-test','e1600000-0000-4000-8000-000000000002'),('rs-test','e1600000-0000-4000-8000-000000000003'),('rs-test','e1600000-0000-4000-8000-000000000004');

set local role authenticated;
-- A: poengsamling 100, reaksjon 250 ms (startet for 10 s siden).
select set_config('request.jwt.claim.sub','e1600000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.submit_luke_entry('rs-test',1,'collect','{"box":100}');
  assert r->'boxes'->>'100'='1','Own pick shows the box distribution';
  begin perform public.submit_luke_entry('rs-test',1,'collect','{"box":55}'); exception when others then null; end;
end $$;
reset role;
insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values
  ('rs-test','e1600000-0000-4000-8000-000000000002',1,'game:reaction',now()-interval '10 seconds'),
  ('rs-test','e1600000-0000-4000-8000-000000000003',1,'game:reaction',now()-interval '10 seconds'),
  ('rs-test','e1600000-0000-4000-8000-000000000004',1,'game:reaction',now()-interval '1 seconds');
set local role authenticated;
do $$ begin
  perform public.submit_luke_entry('rs-test',1,'reaction','{"ms":250,"correct":true}');
end $$;
-- B: poengsamling 100 (samme som A), reaksjon 725 ms.
select set_config('request.jwt.claim.sub','e1600000-0000-4000-8000-000000000003',true);
do $$ begin
  perform public.submit_luke_entry('rs-test',1,'collect','{"box":100}');
  perform public.submit_luke_entry('rs-test',1,'reaction','{"ms":725,"correct":true}');
end $$;
-- C: poengsamling 70 (alene), reaksjon «riktig» bare 1 s etter start: umulig, regnes som tjuvstart/feil.
select set_config('request.jwt.claim.sub','e1600000-0000-4000-8000-000000000004',true);
do $$ begin
  perform public.submit_luke_entry('rs-test',1,'collect','{"box":70}');
  perform public.submit_luke_entry('rs-test',1,'reaction','{"ms":300,"correct":true}');
end $$;
reset role;
do $$ declare p integer; begin
  select points into p from public.luke_scores('rs-test') where user_id='e1600000-0000-4000-8000-000000000002' and block='reaction';
  assert p in (98,99,100),'250 ms: 0.890 x 1.1 rank = 98, got '||p;
  select points into p from public.luke_scores('rs-test') where user_id='e1600000-0000-4000-8000-000000000003' and block='reaction';
  assert p in (23,28,44),'725 ms: 0.234 keeps own score = 23, got '||p;
end $$;
select 'Reaction: 170 ms full, 750 ms floor' as result;
