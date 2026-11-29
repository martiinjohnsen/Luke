begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('e1000000-0000-4000-8000-000000000001','cr-owner@example.invalid',now()),('e1000000-0000-4000-8000-000000000002','cr-a@example.invalid',now()),
 ('e1000000-0000-4000-8000-000000000003','cr-b@example.invalid',now()),('e1000000-0000-4000-8000-000000000004','cr-c@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('cr-test','e1000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('collect','reaction'),
    'collect',jsonb_build_object('maxScore',100),
    'reaction',jsonb_build_object('target','sym:star','count',4,'maxScore',100,'minusScore',20)))));
insert into public.luke_members(calendar_id,user_id) values('cr-test','e1000000-0000-4000-8000-000000000002'),('cr-test','e1000000-0000-4000-8000-000000000003'),('cr-test','e1000000-0000-4000-8000-000000000004');

set local role authenticated;
-- A: poengsamling 100, reaksjon 250 ms (startet for 10 s siden).
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.submit_luke_entry('cr-test',1,'collect','{"box":100}');
  assert r->'boxes'->>'100'='1','Own pick shows the box distribution';
  begin perform public.submit_luke_entry('cr-test',1,'collect','{"box":55}'); exception when others then null; end;
end $$;
reset role;
insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values
  ('cr-test','e1000000-0000-4000-8000-000000000002',1,'game:reaction',now()-interval '10 seconds'),
  ('cr-test','e1000000-0000-4000-8000-000000000003',1,'game:reaction',now()-interval '10 seconds'),
  ('cr-test','e1000000-0000-4000-8000-000000000004',1,'game:reaction',now()-interval '1 seconds');
set local role authenticated;
do $$ begin
  perform public.submit_luke_entry('cr-test',1,'reaction','{"ms":250,"correct":true}');
end $$;
-- B: poengsamling 100 (samme som A), reaksjon 725 ms.
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$ begin
  perform public.submit_luke_entry('cr-test',1,'collect','{"box":100}');
  perform public.submit_luke_entry('cr-test',1,'reaction','{"ms":725,"correct":true}');
end $$;
-- C: poengsamling 70 (alene), reaksjon «riktig» bare 1 s etter start: umulig, regnes som tjuvstart/feil.
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000004',true);
do $$ begin
  perform public.submit_luke_entry('cr-test',1,'collect','{"box":70}');
  perform public.submit_luke_entry('cr-test',1,'reaction','{"ms":300,"correct":true}');
end $$;
reset role;
do $$ declare p integer; s record; begin
  select points into p from public.luke_scores('cr-test') where user_id='e1000000-0000-4000-8000-000000000002' and block='collect';
  assert p=0,'Shared box gives nothing, got '||p;
  select points into p from public.luke_scores('cr-test') where user_id='e1000000-0000-4000-8000-000000000004' and block='collect';
  assert p=70,'Unique box gives its value, got '||p;
  select points into p from public.luke_scores('cr-test') where user_id='e1000000-0000-4000-8000-000000000002' and block='reaction';
  assert p=100,'Fastest reaction gets max, got '||p;
  select points into p from public.luke_scores('cr-test') where user_id='e1000000-0000-4000-8000-000000000003' and block='reaction';
  assert p=75,'Middle reaction keeps its own score, got '||p;
  select * into s from public.luke_scores('cr-test') where user_id='e1000000-0000-4000-8000-000000000004' and block='reaction';
  assert s.failed and s.points=-20,'Impossible early tap fails with minus points, got '||s.points;
  assert (select value->>'reason' from public.luke_entries where user_id='e1000000-0000-4000-8000-000000000004' and block='reaction')='wrong','Reason stored';
  assert (select seconds from public.luke_scores('cr-test') where user_id='e1000000-0000-4000-8000-000000000002' and block='reaction') is null,'Reaction time does not count as task time';
end $$;
update public.luke_calendars set document=jsonb_set(document,'{doors,0,collect,boxes}','3') where id='cr-test';
delete from public.luke_entries where calendar_id='cr-test' and block='collect';
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$ declare ok boolean:=false; begin
  begin perform public.submit_luke_entry('cr-test',1,'collect','{"box":90}'); exception when others then ok:=true; end;
  assert ok,'With three boxes (100, 70, 30) a 90 box is rejected';
  perform public.submit_luke_entry('cr-test',1,'collect','{"box":70}');
end $$;
reset role;
rollback;
do $$ begin
  assert exists(select 1 from public.luke_door_media(jsonb_build_object('doors',jsonb_build_array(jsonb_build_object('day',3,'reaction',jsonb_build_object('target','luke-media:abc/x.webp','count',4))))) where source='luke-media:abc/x.webp' and day=3),'Reaction image counts as door media';
end $$;
select 'Collect and reaction: unique boxes score, shared boxes zero, reaction speed with rank blend, early or wrong taps fail, own reaction image is door media' as result;
