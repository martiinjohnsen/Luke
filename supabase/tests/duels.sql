begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a9300000-0000-4000-8000-000000000001','duel-owner@example.invalid',now()),('a9300000-0000-4000-8000-000000000002','duel-a@example.invalid',now()),
 ('a9300000-0000-4000-8000-000000000003','duel-b@example.invalid',now());
-- 2020: dagene er over. Dag 1 snøballkrig (3 × 3), dag 2 kortduell (4 kort), dag 3 lager, dag 4 sledelasten (3 vekter), dag 5 lager (for mye).
insert into public.luke_calendars(id,owner_id,document) values('duel-test','a9300000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('snowball'),'snowball',jsonb_build_object('maxScore',100,'size',3)),
  jsonb_build_object('day',2,'kind','message','title','','body','','contentOrder',jsonb_build_array('duel'),'duel',jsonb_build_object('maxScore',100,'cards',4)),
  jsonb_build_object('day',3,'kind','message','title','','body','','contentOrder',jsonb_build_array('store'),'store',jsonb_build_object('maxScore',80)),
  jsonb_build_object('day',4,'kind','message','title','','body','','contentOrder',jsonb_build_array('load'),'load',jsonb_build_object('maxScore',60,'weights',3)),
  jsonb_build_object('day',5,'kind','message','title','','body','','contentOrder',jsonb_build_array('store'),'store',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('duel-test','a9300000-0000-4000-8000-000000000002'),('duel-test','a9300000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','a9300000-0000-4000-8000-000000000002',true);
do $$
declare bad text;
begin
  -- A: skjold 0 1 2 3, snøballer 4 5 6 7 (lagres sortert).
  perform public.submit_luke_entry('duel-test',1,'snowball','{"choice":"3.2.1.0;7.6.5.4"}');
  perform public.submit_luke_entry('duel-test',2,'duel','{"choice":"3.2.1.0"}');
  perform public.submit_luke_entry('duel-test',3,'store','{"choice":"40"}');
  perform public.submit_luke_entry('duel-test',4,'load','{"choice":"10.9.1"}');
  perform public.submit_luke_entry('duel-test',5,'store','{"choice":"70"}');
  foreach bad in array array['{"choice":"0.1.2;4.5.6.7"}','{"choice":"0.1.2.2;4.5.6.7"}','{"choice":"0.1.2.9;4.5.6.7"}','{"choice":"x"}'] loop
    begin perform public.submit_luke_entry('duel-test',1,'snowball',bad::jsonb); raise exception 'Invalid move accepted: %',bad; exception when raise_exception then if sqlerrm like 'Invalid move accepted%' then raise; end if; end;
  end loop;
  foreach bad in array array['{"choice":"0.1.2"}','{"choice":"0.1.2.2"}','{"choice":"1.2.3.4"}'] loop
    begin perform public.submit_luke_entry('duel-test',2,'duel',bad::jsonb); raise exception 'Invalid move accepted: %',bad; exception when raise_exception then if sqlerrm like 'Invalid move accepted%' then raise; end if; end;
  end loop;
  foreach bad in array array['{"choice":"101"}','{"choice":"-1"}','{"choice":"050"}'] loop
    begin perform public.submit_luke_entry('duel-test',3,'store',bad::jsonb); raise exception 'Invalid move accepted: %',bad; exception when raise_exception then if sqlerrm like 'Invalid move accepted%' then raise; end if; end;
  end loop;
  foreach bad in array array['{"choice":"1.2"}','{"choice":"1.1.2"}','{"choice":"0.1.2"}','{"choice":"9.10.11"}'] loop
    begin perform public.submit_luke_entry('duel-test',4,'load',bad::jsonb); raise exception 'Invalid move accepted: %',bad; exception when raise_exception then if sqlerrm like 'Invalid move accepted%' then raise; end if; end;
  end loop;
end $$;
select set_config('request.jwt.claim.sub','a9300000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; begin
  -- B: skjold 4 5 8 0 (stopper to av As snøballer), snøballer 0 1 8 7 (to treffer: 8 og 7).
  perform public.submit_luke_entry('duel-test',1,'snowball','{"choice":"0.4.5.8;0.1.7.8"}');
  -- Kort (plassene: 0 laveste): A 3 2 1 0, B 2 1 3 0 → A vinner plass 1 og 2, B vinner plass 3, likt på plass 4.
  perform public.submit_luke_entry('duel-test',2,'duel','{"choice":"2.1.3.0"}');
  perform public.submit_luke_entry('duel-test',3,'store','{"choice":"60"}');
  -- Vekter: A 1 9 10, B 10 8 2 → 10 faller av. A 10 kg, B 10 kg: likt.
  perform public.submit_luke_entry('duel-test',4,'load','{"choice":"2.8.10"}');
  perform public.submit_luke_entry('duel-test',5,'store','{"choice":"31"}');
  r:=public.get_luke_duel('duel-test',1,'snowball');
  assert r->'result'->>'partnerChoice'='0.1.2.3;4.5.6.7' and (r->'result'->>'points')::integer=50,'Snowball: two of four hits';
  begin perform public.get_luke_duel('duel-test',1,'rps'); raise exception 'Other blocks accepted'; exception when raise_exception then if sqlerrm='Other blocks accepted' then raise; end if; end;
end $$;
reset role;
do $$
declare a uuid:='a9300000-0000-4000-8000-000000000002'; b uuid:='a9300000-0000-4000-8000-000000000003';
begin
  assert (select value->>'choice' from public.luke_entries where calendar_id='duel-test' and day=1 and block='snowball' and user_id=a)='0.1.2.3;4.5.6.7','The move is stored sorted';
  assert (select points from public.luke_scores('duel-test',1) where user_id=a and block='snowball')=50,'A hits 6 and 7 (4 and 5 are blocked)';
  assert (select points from public.luke_scores('duel-test',1) where user_id=b and block='snowball')=50,'B hits 7 and 8';
  assert (select points from public.luke_scores('duel-test',2) where user_id=a and block='duel')=50,'A wins two of four tricks';
  assert (select points from public.luke_scores('duel-test',2) where user_id=b and block='duel')=25,'B wins one; the tie counts for nobody';
  assert (select points from public.luke_scores('duel-test',3) where user_id=a and block='store')=32,'Store: 40 % of 80';
  assert (select points from public.luke_scores('duel-test',3) where user_id=b and block='store')=48,'Store: 60 % of 80';
  assert (select bool_and(points=30) from public.luke_scores('duel-test',4) where block='load'),'Equal sleds split the pot';
  assert (select bool_and(points=0) from public.luke_scores('duel-test',5) where block='store'),'Over 100 % together: nobody gets anything';
  assert (select count(*) from public.luke_scores('duel-test') where block in ('snowball','duel','store','load') and provisional)=0,'Results are final';
  -- Poengreglene direkte.
  assert public.luke_duel_points('load',60,'1.9.10','2.8.9')=60,'Heavier sled takes the pot';
  assert public.luke_duel_points('load',60,'1.2.3',null)=30 and public.luke_duel_points('snowball',100,'0.1.2.3;4.5.6.7',null)=50,'No opponent: half the pot';
  assert public.luke_duel_points('store',100,'60','50',20)=-20 and public.luke_duel_points('store',100,'60','40',20)=60 and public.luke_duel_points('store',100,'60','50',0)=0,'Store: minus points when over 100 %';
  assert public.luke_duel_points('store',100,'80',null)=50 and public.luke_duel_points('store',100,'30',null)=30,'No opponent in the store: what you took, at most half';
  assert public.luke_duel_points('snowball',100,'0.1.2.3;4.5.6.7','4.5.6.7;0.1.2.3')=0,'Every snowball blocked gives nothing';
  assert public.luke_duel_points('snowball',100,'0.1.2.3;4.5.6.7','0.1.2.3;8.8.8.8')=100,'Every snowball hits';
  assert public.luke_duel_move('snowball','{"size":4}','0.1.2.3.4.5.6;7.8.9.10.11.12.15')='0.1.2.3.4.5.6;7.8.9.10.11.12.15','Four by four: seven of each';
  assert public.luke_duel_move('snowball','{"size":4}','0.1.2.3;4.5.6.7') is null,'Four by four needs seven';
  assert public.luke_duel_move('duel','{"cards":6}','5.4.3.2.1.0')='5.4.3.2.1.0' and public.luke_duel_move('duel','{}','0.1.2.3.4')='0.1.2.3.4','Six cards, and five by default';
end $$;
-- Avgjort så snart begge har valgt (før dagen er over).
insert into public.luke_calendars(id,owner_id,document) values('duel-future','a9300000-0000-4000-8000-000000000001',jsonb_build_object('year',extract(year from now())::integer+1,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('load'),'load',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('duel-future','a9300000-0000-4000-8000-000000000002'),('duel-future','a9300000-0000-4000-8000-000000000003');
insert into public.luke_entries(calendar_id,user_id,day,block,value) values('duel-future','a9300000-0000-4000-8000-000000000002',1,'load','{"choice":"7.8.9.10"}');
do $$ begin
  assert not (select ended from public.luke_duel_pairs('duel-future',1,'load') where user_id='a9300000-0000-4000-8000-000000000002'),'Waits for the opponent';
  assert (select other from public.luke_duel_pairs('duel-future',1,'load') where user_id='a9300000-0000-4000-8000-000000000002') is null,'The opponent has not chosen yet';
end $$;
insert into public.luke_entries(calendar_id,user_id,day,block,value) values('duel-future','a9300000-0000-4000-8000-000000000003',1,'load','{"choice":"1.2.3.10"}');
do $$ begin
  assert (select bool_and(ended) from public.luke_duel_pairs('duel-future',1,'load')),'Decided when both have chosen';
  assert (select public.luke_duel_points('load',100,choice,other) from public.luke_duel_pairs('duel-future',1,'load') where user_id='a9300000-0000-4000-8000-000000000002')=100,'24 kg beats 6 kg';
end $$;
select set_config('request.jwt.claim.sub','a9300000-0000-4000-8000-000000000001',true);
do $$ declare r jsonb; begin
  -- Eieren ser motstanderen til alle i motspillene.
  r:=public.get_luke_owner_pairs('duel-test',4);
  assert r->'load'->>'a9300000-0000-4000-8000-000000000002' is not null and r->'load'->>'a9300000-0000-4000-8000-000000000003' is not null,'Owner sees both opponents: '||r;
  assert not r ? 'store','Only blocks in the door: '||r;
end $$;
select 'Snowball fight, card duel, Santa''s storehouse and sled load: moves are validated and scored like rock, paper, scissors' as result;
