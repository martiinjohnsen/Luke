begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a9200000-0000-4000-8000-000000000001','rps-owner@example.invalid',now()),('a9200000-0000-4000-8000-000000000002','rps-a@example.invalid',now()),
 ('a9200000-0000-4000-8000-000000000003','rps-b@example.invalid',now());
-- Dag 1: A stein mot B saks. Dag 2: begge papir. (2020: dagene er over; kalenderen er laget nå, så ingen frist.)
insert into public.luke_calendars(id,owner_id,document) values('rps-test','a9200000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('rps'),'rps',jsonb_build_object('maxScore',100)),
  jsonb_build_object('day',2,'kind','message','title','','body','','contentOrder',jsonb_build_array('rps'),'rps',jsonb_build_object('maxScore',60)))));
insert into public.luke_members(calendar_id,user_id) values('rps-test','a9200000-0000-4000-8000-000000000002'),('rps-test','a9200000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','a9200000-0000-4000-8000-000000000002',true);
do $$ begin
  perform public.submit_luke_entry('rps-test',1,'rps','{"choice":"rock"}');
  perform public.submit_luke_entry('rps-test',2,'rps','{"choice":"paper"}');
  begin perform public.submit_luke_entry('rps-test',2,'rps','{"choice":"lizard"}'); raise exception 'Invalid choice accepted'; exception when raise_exception then if sqlerrm='Invalid choice accepted' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','a9200000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; begin
  perform public.submit_luke_entry('rps-test',1,'rps','{"choice":"scissors"}');
  perform public.submit_luke_entry('rps-test',2,'rps','{"choice":"paper"}');
  r:=public.get_luke_rps('rps-test',1);
  assert r->>'choice'='scissors' and r->'result'->>'partnerChoice'='rock' and (r->'result'->>'points')::integer=0,'Scissors loses to rock';
end $$;
reset role;
do $$ begin
  assert (select points from public.luke_scores('rps-test',1) where user_id='a9200000-0000-4000-8000-000000000002' and block='rps')=100,'Rock beats scissors: the whole pot';
  assert (select points from public.luke_scores('rps-test',1) where user_id='a9200000-0000-4000-8000-000000000003' and block='rps')=0,'The loser gets nothing';
  assert (select bool_and(points=30) from public.luke_scores('rps-test',2) where block='rps'),'A draw gives half the pot each';
  assert (select count(*) from public.luke_scores('rps-test') where block='rps' and provisional)=0,'Results are final';
end $$;
-- Avgjort så snart begge har valgt (før dagen er over), også i del eller stjel.
insert into public.luke_calendars(id,owner_id,document) values('rps-future','a9200000-0000-4000-8000-000000000001',jsonb_build_object('year',extract(year from now())::integer+1,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('rps','steal'),'rps',jsonb_build_object('maxScore',100),'steal',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('rps-future','a9200000-0000-4000-8000-000000000002'),('rps-future','a9200000-0000-4000-8000-000000000003');
insert into public.luke_entries(calendar_id,user_id,day,block,value) values('rps-future','a9200000-0000-4000-8000-000000000002',1,'rps','{"choice":"paper"}'),
  ('rps-future','a9200000-0000-4000-8000-000000000002',1,'steal','{"choice":"steal"}');
do $$ begin
  assert not (select ended from public.luke_duel_pairs('rps-future',1,'rps') where user_id='a9200000-0000-4000-8000-000000000002'),'Waits for the opponent';
  assert not (select ended from public.luke_steal_pairs('rps-future',1) where user_id='a9200000-0000-4000-8000-000000000002'),'Steal waits for the partner';
end $$;
insert into public.luke_entries(calendar_id,user_id,day,block,value) values('rps-future','a9200000-0000-4000-8000-000000000003',1,'rps','{"choice":"rock"}'),
  ('rps-future','a9200000-0000-4000-8000-000000000003',1,'steal','{"choice":"share"}');
do $$ begin
  assert (select bool_and(ended) from public.luke_duel_pairs('rps-future',1,'rps')),'Decided when both have chosen';
  assert (select bool_and(ended) from public.luke_steal_pairs('rps-future',1)),'Steal is decided when both have chosen';
  assert (select other from public.luke_duel_pairs('rps-future',1,'rps') where user_id='a9200000-0000-4000-8000-000000000002')='rock','The opponent''s choice is known right away';
end $$;
select 'Rock, paper, scissors: win takes the pot, draw splits it, decided as soon as both have chosen (also steal)' as result;
