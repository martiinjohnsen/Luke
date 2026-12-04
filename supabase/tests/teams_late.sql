begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a8000000-0000-4000-8000-000000000001','tl-owner@example.invalid',now()),('a8000000-0000-4000-8000-000000000002','tl-a@example.invalid',now()),
 ('a8000000-0000-4000-8000-000000000003','tl-b@example.invalid',now()),('a8000000-0000-4000-8000-000000000004','tl-c@example.invalid',now()),
 ('a8000000-0000-4000-8000-000000000005','tl-d@example.invalid',now()),('a8000000-0000-4000-8000-000000000006','tl-e@example.invalid',now());
-- Kalenderen ble laget før desember 2020, så dag 1 hadde frist (dagen var over 2. desember 2020).
insert into public.luke_calendars(id,owner_id,document,created_at) values('tl-test','a8000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('either','number','steal','teams'),
    'either',jsonb_build_object('question','Gløgg eller kakao?','a','Gløgg','b','Kakao','maxScore',100),
    'number',jsonb_build_object('maxScore',100),'steal',jsonb_build_object('maxScore',100),
    'teams',jsonb_build_object('count',2,'prizes',jsonb_build_array(20,0))))),'2020-11-01');
insert into public.luke_members(calendar_id,user_id) values('tl-test','a8000000-0000-4000-8000-000000000002'),('tl-test','a8000000-0000-4000-8000-000000000003'),
  ('tl-test','a8000000-0000-4000-8000-000000000004'),('tl-test','a8000000-0000-4000-8000-000000000005'),('tl-test','a8000000-0000-4000-8000-000000000006');
-- A, B og C svarte i tide 1. desember 2020. D glemte dagen.
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
  ('tl-test','a8000000-0000-4000-8000-000000000002',1,'either','{"choice":"a"}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000003',1,'either','{"choice":"b"}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000004',1,'either','{"choice":"b"}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000002',1,'number','{"number":1}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000003',1,'number','{"number":2}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000004',1,'number','{"number":3}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000002',1,'steal','{"choice":"share"}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000003',1,'steal','{"choice":"share"}','2020-12-01 12:00+01'),
  ('tl-test','a8000000-0000-4000-8000-000000000004',1,'steal','{"choice":"share"}','2020-12-01 12:00+01');
create temp table tl_before as select user_id,block,points from public.luke_scores('tl-test') where block<>'teams' and user_id not in ('a8000000-0000-4000-8000-000000000005','a8000000-0000-4000-8000-000000000006');
-- Laget: D har ikke gjort dagens konkurranser og teller som snittet av resten av laget.
create temp table tl_team as select (x->>'id')::uuid id,(x->>'team')::integer team,(x->>'points')::integer points,(x->>'done')::boolean done
  from jsonb_array_elements((select public.get_luke_teams('tl-test',1) from (select set_config('request.jwt.claim.sub','a8000000-0000-4000-8000-000000000001',true)) s)->'members') x;
do $$ declare d_team integer; mate integer; other_avg numeric; own_avg numeric; begin
  assert (select not done from tl_team where id='a8000000-0000-4000-8000-000000000005'),'Missing member does not count';
  assert (select bool_and(done) from tl_team where id not in ('a8000000-0000-4000-8000-000000000005','a8000000-0000-4000-8000-000000000006')),'Members who did everything count';
  select team into d_team from tl_team where id='a8000000-0000-4000-8000-000000000005';
  select avg(points) into own_avg from tl_team where team=d_team and done;
  select avg(points) into other_avg from tl_team where team<>d_team and done;
  -- Premien går til laget med høyest snitt blant dem som gjorde alt (lagene er like store).
  -- Laget til D får premien hvis snittet er høyest; D selv får den aldri (telte som snittet).
  assert (select max(s.points) from public.luke_scores('tl-test') s join tl_team t on t.id=s.user_id where s.block='teams' and t.team=d_team and t.done)
    =case when own_avg>=coalesce(other_avg,0) then 20 else 0 end,'Team prize uses the average for the missing member';
  assert (select points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000005' and block='teams')=0,'The missing member gets no team prize';
end $$;
-- D gjør dagen to år senere: alt godtas, D får poeng med en gang, og ingen andres poeng endres.
-- Velg et tall og enten eller stenges nå når dagen er over (closed_choices.sql); her testes poengene for sene svar som ble lagret før det.
do $$ begin if exists(select 1 from pg_trigger where tgname='luke_closed_choice') then execute 'alter table public.luke_entries disable trigger luke_closed_choice'; end if; end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a8000000-0000-4000-8000-000000000005',true);
do $$ begin
  perform public.submit_luke_entry('tl-test',1,'either','{"choice":"a"}');
  perform public.submit_luke_entry('tl-test',1,'number','{"number":1}');
  perform public.submit_luke_entry('tl-test',1,'steal','{"choice":"steal"}');
end $$;
reset role;
-- D svarte for en time siden; E svarer nå (etter D).
update public.luke_entries set created_at=now()-interval '1 hour' where calendar_id='tl-test' and user_id='a8000000-0000-4000-8000-000000000005';
create temp table tl_d as select block,points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000005' and block<>'teams';
set local role authenticated;
select set_config('request.jwt.claim.sub','a8000000-0000-4000-8000-000000000006',true);
do $$ begin
  perform public.submit_luke_entry('tl-test',1,'either','{"choice":"a"}');
  perform public.submit_luke_entry('tl-test',1,'number','{"number":1}');
end $$;
reset role;
do $$ begin
  -- E måles også mot D: enten eller a=3 mot b=2 gir 0 (uten D ville det vært likt), tallet 1 valgt av 3 av 5 gir 40.
  assert (select points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000006' and block='either')=0,'Later late answers include earlier late answers (either)';
  assert (select points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000006' and block='number')=40,'Later late answers include earlier late answers (number)';
  assert not exists(select 1 from tl_d b join public.luke_scores('tl-test') s on s.block=b.block and s.user_id='a8000000-0000-4000-8000-000000000005' where s.points<>b.points),'A later answer does not change an earlier late answer';
end $$;
do $$ begin
  assert not exists(select 1 from tl_before b join public.luke_scores('tl-test') s on s.user_id=b.user_id and s.block=b.block where s.points<>b.points),'Late answers never change on-time scores '||(select string_agg(b.user_id||' '||b.block||' '||b.points||'->'||s.points,'; ') from tl_before b join public.luke_scores('tl-test') s on s.user_id=b.user_id and s.block=b.block where s.points<>b.points);
  -- Enten eller i tide: a=1, b=2. Med D: a=2, b=2, likt = halvparten.
  assert (select points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000005' and block='either')=50,'Late either is scored against on-time picks';
  -- Velg et tall: 1 valgt av A i tide; med D 2 av 4 = 50.
  assert (select points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000005' and block='number')=50,'Late number is scored against on-time picks';
  -- Del eller stjel: alle andre delte, så å stjele gir alt.
  assert (select points from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000005' and block='steal')=100,'Late steal meets an on-time choice';
  assert (select bool_and(done and not provisional) from public.luke_scores('tl-test') where user_id='a8000000-0000-4000-8000-000000000005' and block<>'teams'),'Late answers are final right away';
end $$;
do $$ begin
  -- Sene svar teller ikke for laget (D teller fortsatt som snittet).
  perform set_config('request.jwt.claim.sub','a8000000-0000-4000-8000-000000000001',true);
  assert not ((select public.get_luke_teams('tl-test',1))->'members' @> jsonb_build_array(jsonb_build_object('id','a8000000-0000-4000-8000-000000000005','done',true))),'Late answers do not count for the team';
end $$;
do $$ begin
  assert public.luke_fair_seconds(6.2,'3.017')=3.017,'Phone time is used (network delay does not count)';
  assert public.luke_fair_seconds(6,'9')=6,'Phone time can never be longer than the server time';
  assert public.luke_fair_seconds(80,'1')=20 and public.luke_fair_seconds(40,'1')=1,'Phone time can be at most 60 s shorter';
  assert public.luke_fair_seconds(6,null)=6 and public.luke_fair_seconds(6,'abc')=6,'Missing phone time uses the server time';
end $$;
select 'Teams and late answers: missing members count as the team average, late answers are allowed and never change on-time scores' as result;
