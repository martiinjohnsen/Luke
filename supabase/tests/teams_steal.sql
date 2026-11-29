begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('f1000000-0000-4000-8000-000000000001','ts-owner@example.invalid',now()),('f1000000-0000-4000-8000-000000000002','ts-a@example.invalid',now()),
 ('f1000000-0000-4000-8000-000000000003','ts-b@example.invalid',now()),('f1000000-0000-4000-8000-000000000004','ts-c@example.invalid',now()),
 ('f1000000-0000-4000-8000-000000000005','ts-d@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ts-test','f1000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('number','steal','teams'),
    'number',jsonb_build_object('prompt','Velg','maxScore',100),
    'steal',jsonb_build_object('maxScore',100),
    'teams',jsonb_build_object('count',2,'prizes',jsonb_build_array(20,0))))));
insert into public.luke_members(calendar_id,user_id) values('ts-test','f1000000-0000-4000-8000-000000000002'),('ts-test','f1000000-0000-4000-8000-000000000003'),
  ('ts-test','f1000000-0000-4000-8000-000000000004'),('ts-test','f1000000-0000-4000-8000-000000000005');
-- Valg i del eller stjel (D svarer ikke) og ulike tall, så lagene får ulike poeng.
insert into public.luke_entries(calendar_id,user_id,day,block,value) values
  ('ts-test','f1000000-0000-4000-8000-000000000002',1,'steal','{"choice":"share"}'),
  ('ts-test','f1000000-0000-4000-8000-000000000003',1,'steal','{"choice":"steal"}'),
  ('ts-test','f1000000-0000-4000-8000-000000000004',1,'steal','{"choice":"share"}'),
  ('ts-test','f1000000-0000-4000-8000-000000000002',1,'number','{"number":1}'),
  ('ts-test','f1000000-0000-4000-8000-000000000003',1,'number','{"number":2}');
do $$ declare r record; expected integer; mine text; other text; t record; best numeric; n integer;
begin
  -- Del eller stjel: alle er paret, og poengene følger reglene ut fra (eventuelt byttet) partners valg.
  for r in select * from public.luke_steal_pairs('ts-test',1) loop
    assert r.ended,'2020 is over';
    assert r.partner is not null and r.partner<>r.user_id,'Everyone gets a partner';
    if r.choice is not null then
      assert r.final_partner is not null and r.final_partner<>r.user_id,'Responders get a responding partner';
      assert (select choice from public.luke_steal_pairs('ts-test',1) x where x.user_id=r.final_partner) is not null,'Final partner answered';
    end if;
    expected:=case when r.choice is null then 0 when r.choice='share' and r.other='share' then 50 when r.choice='steal' and r.other='share' then 100 else 0 end;
    assert (select points from public.luke_scores('ts-test') s where s.user_id=r.user_id and s.block='steal')=expected,
      'Steal points follow the rules for '||r.user_id||' ('||coalesce(r.choice,'-')||' vs '||coalesce(r.other,'-')||')';
  end loop;
  -- Lagkamp: to lag à to; laget med flest poeng får 20 hver, det andre 0.
  select count(distinct team) into n from (select user_id,((row_number() over(order by md5('ts-test:1:team:'||user_id)))-1)%2 team from public.luke_members where calendar_id='ts-test') x;
  assert n=2,'Two teams';
  assert (select count(*) from public.luke_scores('ts-test') where block='teams' and points=20)>=2,'Winning team members get the prize';
  assert (select count(*) from public.luke_scores('ts-test') where block='teams')=4,'Everyone has a team row';
  assert not exists(select 1 from public.luke_scores('ts-test') where block='teams' and points not in (0,20)),'Only prize values';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000005',true);
do $$ declare r jsonb; ok boolean:=false; person jsonb; begin
  begin perform public.submit_luke_entry('ts-test',1,'steal','{"choice":"steal"}'); exception when insufficient_privilege then ok:=true; end;
  assert ok,'Too late to choose after the day is over';
  r:=public.get_luke_steal('ts-test',1);
  assert r->'partner'->>'name' is not null and r->>'choice' is null,'Partner card without own choice';
  r:=public.get_luke_teams('ts-test',1);
  assert (r->>'count')::integer=2 and jsonb_array_length(r->'members')=4 and (r->>'ended')::boolean,'Teams are visible to members';
  select value into person from jsonb_array_elements(public.get_luke_participants('ts-test')->'participants') where (value->>'self')::boolean;
  assert exists(select 1 from jsonb_array_elements(person->'scores') x where x->>'block'='teams'),'Team bonus is part of the scores';
end $$;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.get_luke_steal('ts-test',1);
  assert r->>'choice'='share' and r->'result'->>'points' is not null,'Result is shown after the day is over';
end $$;
reset role;
rollback;
select 'Teams and steal: pairing, re-pairing, steal rules, team prizes after the day, members see teams and partners' as result;
