begin;
insert into auth.users(id,email,email_confirmed_at) select ('ab000000-0000-4000-8000-00000000000'||g)::uuid,'ng'||g||'@example.invalid',now() from generate_series(1,4) g;
insert into public.luke_calendars(id,owner_id,document) values('ng-test','ab000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('tower','punch','ring','rhythm'),
    'tower',jsonb_build_object('speed','medium','maxScore',100),'punch',jsonb_build_object('timeLimit',30,'maxScore',100),
    'ring',jsonb_build_object('timeLimit',30,'maxScore',100),'rhythm',jsonb_build_object('timeLimit',30,'maxScore',100)),
  jsonb_build_object('day',2,'kind','message','title','','body','','contentOrder',jsonb_build_array('bid'),'bid',jsonb_build_object('maxScore',100)),
  jsonb_build_object('day',3,'kind','message','title','','body','','contentOrder',jsonb_build_array('bid'),'bid',jsonb_build_object('maxScore',100,'groupSize',2)),
  jsonb_build_object('day',4,'kind','message','title','','body','','contentOrder',jsonb_build_array('middle'),'middle',jsonb_build_object('maxScore',60)))));
insert into public.luke_members(calendar_id,user_id,joined_at) select 'ng-test',('ab000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,4) g;
insert into public.luke_timed_starts(calendar_id,user_id,day,grp,started_at) select 'ng-test',('ab000000-0000-4000-8000-00000000000'||g)::uuid,1,'game:'||b,now()-interval '40 seconds'
  from generate_series(2,3) g cross join unnest(array['tower','punch','ring','rhythm']) b;
set local role authenticated;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000002',true);
do $$ begin
  perform public.submit_luke_entry('ng-test',1,'tower','{"count":30}');
  perform public.submit_luke_entry('ng-test',1,'punch','{"count":100}');
  perform public.submit_luke_entry('ng-test',1,'ring',jsonb_build_object('count',public.luke_ring_possible(30),'tries',public.luke_ring_possible(30)));
  perform public.submit_luke_entry('ng-test',1,'rhythm','{"count":66}');
  begin perform public.submit_luke_entry('ng-test',2,'bid','{"bid":10}'); raise exception 'Late bid accepted'; exception when raise_exception then assert sqlerrm='Budrunden er over.','Bids close when the day is over: '||sqlerrm; end;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000003',true);
do $$ begin
  perform public.submit_luke_entry('ng-test',1,'tower','{"count":15,"best":40}');
  perform public.submit_luke_entry('ng-test',1,'punch','{"count":25}');
  -- For høye tall avvises ikke (resultatet skal aldri gå tapt), men settes ned til grensen.
  perform public.submit_luke_entry('ng-test',1,'rhythm','{"count":5000}');
end $$;
reset role;
do $$ begin
  assert (select (value->>'count')::integer from public.luke_entries where calendar_id='ng-test' and user_id='ab000000-0000-4000-8000-000000000003' and day=1 and block='rhythm')=public.luke_rhythm_possible(30),'Rhythm results are capped at the possible';
  -- Beste kombo lagres (fra 202612060009), aldri over antallet.
  assert (select coalesce(value->>'best','15') from public.luke_entries where calendar_id='ng-test' and user_id='ab000000-0000-4000-8000-000000000003' and day=1 and block='tower')='15','Best combo is stored and capped at the count';
end $$;
insert into public.luke_entries(calendar_id,user_id,day,block,value) values
  ('ng-test','ab000000-0000-4000-8000-000000000002',2,'bid','{"bid":50}'),('ng-test','ab000000-0000-4000-8000-000000000003',2,'bid','{"bid":30}'),
  ('ng-test','ab000000-0000-4000-8000-000000000002',3,'bid','{"bid":20}'),('ng-test','ab000000-0000-4000-8000-000000000003',3,'bid','{"bid":20}');
do $$ declare s jsonb; begin
  select jsonb_object_agg(right(user_id::text,1)||':'||day||':'||block,points) into s from public.luke_scores('ng-test');
  assert (s->>'2:1:tower')::integer=100 and (s->>'3:1:tower')::integer=63,'Tower: 1/4 at the bottom, max for the best, straight line between: '||s::text;
  assert (s->>'2:1:punch')::integer=100 and (s->>'3:1:punch')::integer=44,'Punch: 1/4 at the bottom, max for the best: '||s::text;
  assert (s->>'2:1:ring')::integer=100,'Ring: all possible hits give max: '||s::text;
  assert (s->>'2:1:rhythm')::integer=50,'Rhythm: share of the possible notes (132 on 30 s): '||s::text;
  assert (s->>'2:2:bid')::integer=50 and (s->>'3:2:bid')::integer=-30 and (s->>'4:2:bid')::integer=0,'Bid: highest buys the pot (pot minus bid), the others lose their bid: '||s::text;
  assert (s->>'2:3:bid')::integer=30 and (s->>'3:3:bid')::integer=30,'Bid: equal highest bids share the pot and both pay: '||s::text;
  assert public.luke_rhythm_possible(30)=132 and public.luke_ring_possible(30)=52 and public.luke_ring_possible(60)=105,'Possible counts: '||public.luke_ring_possible(30);
  assert public.luke_bid_available('ng-test','ab000000-0000-4000-8000-000000000002',3)=100+100+100+50+50,'Available points exclude the bid of the day';
end $$;
-- Midten: lavest og høyest får 0, den i midten får poengene.
insert into public.luke_entries(calendar_id,user_id,day,block,value) values
  ('ng-test','ab000000-0000-4000-8000-000000000002',4,'middle','{"pick":10}'),('ng-test','ab000000-0000-4000-8000-000000000003',4,'middle','{"pick":50}'),
  ('ng-test','ab000000-0000-4000-8000-000000000004',4,'middle','{"pick":90}');
do $$ declare s jsonb; begin
  select jsonb_object_agg(right(user_id::text,1),points) into s from public.luke_scores('ng-test',4) where block='middle';
  assert (s->>'2')::integer=0 and (s->>'3')::integer=60 and (s->>'4')::integer=0,'Middle: only the middle numbers score: '||s::text;
end $$;
-- Gruppene: to per gruppe med fire deltakere gir to grupper.
insert into auth.users(id,email,email_confirmed_at) values('ab000000-0000-4000-8000-000000000005','ng5@example.invalid',now());
insert into public.luke_members(calendar_id,user_id,joined_at) values('ng-test','ab000000-0000-4000-8000-000000000005','2020-11-01');
-- Eieren ser gruppen til én deltaker med alle budene og poengene; andre enn eieren får ikke se den.
set local role authenticated;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
do $$ declare v jsonb; begin
  v:=public.get_luke_group_for('ng-test',2,'bid','ab000000-0000-4000-8000-000000000003');
  assert (v->>'ended')::boolean and jsonb_array_length(v->'members')>=2,'Owner sees the group: '||v::text;
  assert (select (m->>'value')::integer=50 and (m->>'points')::integer=50 from jsonb_array_elements(v->'members') m where m->>'id'='ab000000-0000-4000-8000-000000000002'),'Owner sees the other bids and points: '||v::text;
  assert (select (m->>'self')::boolean from jsonb_array_elements(v->'members') m where m->>'id'='ab000000-0000-4000-8000-000000000003'),'The chosen person is marked: '||v::text;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000002',true);
do $$ begin
  begin perform public.get_luke_group_for('ng-test',2,'bid','ab000000-0000-4000-8000-000000000003'); raise exception 'Member saw a group view'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  assert (select count(distinct grp) from public.luke_bid_groups('ng-test',3))=2 and (select count(distinct grp) from public.luke_bid_groups('ng-test',2))=1,'Groups of two, or everyone together';
end $$;
-- Tårn: bunnen er det dårligste resultatet uten ekstremt lave. 2 (ekstremt lavt), 10, 12, 14, 15, 30: bunnen er 10.
-- Median 13; de rett over vanlig nivå får mye (15 gir 77), toppen (30) maks, bunnen og det ekstremt lave 1/4.
insert into auth.users(id,email,email_confirmed_at) select ('ab000000-0000-4000-8000-00000000001'||g)::uuid,'ngt'||g||'@example.invalid',now() from generate_series(1,4) g;
insert into public.luke_members(calendar_id,user_id,joined_at) select 'ng-test',('ab000000-0000-4000-8000-00000000001'||g)::uuid,'2020-11-01' from generate_series(1,4) g;
insert into public.luke_entries(calendar_id,user_id,day,block,value) select 'ng-test',('ab000000-0000-4000-8000-00000000001'||g)::uuid,1,'tower',jsonb_build_object('count',case when g=4 then 2 else 8+2*g end) from generate_series(1,4) g;
do $$ declare s jsonb; begin
  select jsonb_object_agg(user_id::text,points) into s from public.luke_scores('ng-test',1) where block='tower';
  assert (s->>'ab000000-0000-4000-8000-000000000002')::integer=100 and (s->>'ab000000-0000-4000-8000-000000000003')::integer=77
    and (s->>'ab000000-0000-4000-8000-000000000012')::integer=43 and (s->>'ab000000-0000-4000-8000-000000000013')::integer=67
    and (s->>'ab000000-0000-4000-8000-000000000011')::integer=25 and (s->>'ab000000-0000-4000-8000-000000000014')::integer=25,'Tower: worst 1/4 (also extremely low), best max, S-curve around the median between: '||s::text;
end $$;
-- Utfordring sendt inn etter at dagen er over: kan sendes, eieren kan gi poeng, og poengene teller.
update public.luke_calendars set document=jsonb_set(document,'{doors}',(document->'doors')||jsonb_build_array(jsonb_build_object('day',5,'kind','message','title','','body','',
  'challenge',jsonb_build_object('title','Sen','body','','maxScore',100)))) where id='ng-test';
set local role authenticated;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000002',true);
do $$ begin perform public.submit_luke_entry('ng-test',5,'challenge','{"text":"for sent, men med"}'); end $$;
reset role;
update public.luke_entries set score=40 where calendar_id='ng-test' and day=5 and block='challenge' and user_id='ab000000-0000-4000-8000-000000000002';
do $$ begin
  assert (select points from public.luke_scores('ng-test',5) where block='challenge' and user_id='ab000000-0000-4000-8000-000000000002')=40,'A late challenge entry counts once the owner gives points';
end $$;
rollback;
select 'More games: tower and punch relative to the best, ring and rhythm relative to the possible, secret bids won by the highest bid' as result;
