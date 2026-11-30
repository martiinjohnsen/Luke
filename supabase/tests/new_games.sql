begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a8000000-0000-4000-8000-000000000001','ng-owner@example.invalid',now()),('a8000000-0000-4000-8000-000000000002','ng-a@example.invalid',now()),
 ('a8000000-0000-4000-8000-000000000003','ng-b@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ng-test','a8000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('whack','spot'),
    'whack',jsonb_build_object('grid',9,'timeLimit',30,'maxScore',100,'minusScore',2),
    'spot',jsonb_build_object('character','gingerbread','part','pin','variant',1,'timeLimit',30,'maxScore',100,'minusScore',10)))));
insert into public.luke_members(calendar_id,user_id) values('ng-test','a8000000-0000-4000-8000-000000000002'),('ng-test','a8000000-0000-4000-8000-000000000003');
insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) values
  ('ng-test','a8000000-0000-4000-8000-000000000002',1,'game:whack',now()-interval '1 hour'),
  ('ng-test','a8000000-0000-4000-8000-000000000002',1,'game:spot',now()-interval '10 seconds');
do $$ begin
  assert (public.luke_masked_question('{"type":"order","sentence":true,"letters":true,"timeLimit":60,"options":["A","B"]}','1-0-k')->>'letters')='true','Masked word puzzle keeps the letters flag';
  assert (public.luke_masked_question('{"type":"order","sentence":true,"letters":true,"timeLimit":60,"options":["A","B"]}','1-0-k')->>'title')='Ordgåte','Masked word puzzle is called Ordgåte';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a8000000-0000-4000-8000-000000000002',true);
do $$ declare ok boolean:=false; r jsonb; begin
  begin perform public.submit_luke_entry('ng-test',1,'whack','{"hits":41,"elves":0}'); exception when others then ok:=true; end;
  assert ok,'More than 40 santas in 30 seconds is rejected';
  r:=public.submit_luke_entry('ng-test',1,'whack','{"hits":20,"elves":3}');
  assert (r->'scores'->'whack'->>'points')::integer=44,'Half the santas minus three elves at 2 gives 50 − 6, got '||(r->'scores'->'whack'->>'points');
  r:=public.submit_luke_entry('ng-test',1,'spot','{"misses":1}');
  assert (r->'entries'->'spot'->>'seconds')::numeric between 10.9 and 13,'Each miss adds 1 second, got '||(r->'entries'->'spot'->>'seconds');
  assert (r->'scores'->'spot'->>'points')::integer between 20 and 100 and (r->'scores'->'spot'->>'done')::boolean,'Found difference scores by time';
end $$;
select set_config('request.jwt.claim.sub','a8000000-0000-4000-8000-000000000003',true);
do $$ declare ok boolean:=false; begin
  perform public.start_luke_game('ng-test',1,'whack');
  begin perform public.submit_luke_entry('ng-test',1,'whack','{"hits":50,"elves":0}'); exception when others then ok:=true; end;
  assert ok,'Whack result before the time is up is rejected';
  perform public.start_luke_game('ng-test',1,'spot');
end $$;
reset role;
do $$ begin
  assert (select points from public.luke_scores('ng-test') where user_id='a8000000-0000-4000-8000-000000000003' and block='whack')=0,'Unfinished whack gives nothing yet';
  assert not (select done from public.luke_scores('ng-test') where user_id='a8000000-0000-4000-8000-000000000003' and block='spot'),'Started spot is not done yet';
end $$;
update public.luke_timed_starts set started_at=now()-interval '5 minutes' where user_id='a8000000-0000-4000-8000-000000000003';
do $$ begin
  assert (select done and points=0 from public.luke_scores('ng-test') where user_id='a8000000-0000-4000-8000-000000000003' and block='whack'),'Whack never sent is done with 0';
  assert (select done and failed and points=-10 from public.luke_scores('ng-test') where user_id='a8000000-0000-4000-8000-000000000003' and block='spot'),'Spot timed out gives the minus points';
end $$;
rollback;
select 'New games: whack points from santas and elves, spot time with miss penalty, word puzzle mask' as result;
