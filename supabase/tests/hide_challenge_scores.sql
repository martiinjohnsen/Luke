begin;
insert into auth.users(id,email,email_confirmed_at) select ('ad000000-0000-4000-8000-00000000000'||g)::uuid,'hc'||g||'@example.invalid',now() from generate_series(1,3) g;
-- Dagen er i dag (ikke over): år og dag fra klokka i Oslo.
insert into public.luke_calendars(id,owner_id,document,created_at) values ('hc-test','ad000000-0000-4000-8000-000000000001',
  jsonb_build_object('year',extract(year from now() at time zone 'Europe/Oslo')::integer,'doors',jsonb_build_array(jsonb_build_object('day',least(24,extract(day from now() at time zone 'Europe/Oslo')::integer),'kind','message','title','','body','','challenge',jsonb_build_object('task','Gjør noe','maxScore',100)))),now()-interval '60 days');
insert into public.luke_members(calendar_id,user_id,joined_at) select 'hc-test',('ad000000-0000-4000-8000-00000000000'||g)::uuid,now()-interval '60 days' from generate_series(2,3) g;
create temp table hc as select least(24,extract(day from now() at time zone 'Europe/Oslo')::integer) d;
insert into public.luke_entries(calendar_id,user_id,day,block,value,score,rank) select 'hc-test','ad000000-0000-4000-8000-000000000002',d,'challenge','{"text":"Hei"}',70,1 from hc;
insert into public.luke_entries(calendar_id,user_id,day,block,value,rank) select 'hc-test','ad000000-0000-4000-8000-000000000003',d,'challenge','{"text":"Hallo"}',2 from hc;
-- Mottakeren: verken poeng, plassering eller «gitt poeng».
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000002',true);
create temp table rp as select public.get_luke_participants('hc-test') p;
create temp table rs as select public.luke_entry_state('hc-test',(select d from hc),'ad000000-0000-4000-8000-000000000002') s;
do $$ begin
  assert (select bool_and(coalesce((x->>'points')::integer,0)=0) from rp,jsonb_array_elements(p->'participants') q,jsonb_array_elements(q->'scores') x where x->>'block'='challenge'),'Recipients see no challenge points before the day is over';
  assert (select bool_and(x->'rank' is null or x->>'rank' is null) from rp,jsonb_array_elements(p->'participants') q,jsonb_array_elements(q->'entries') x where x->>'block'='challenge'),'Recipients see no ranks';
  assert (select s->'entries'->'challenge'->>'scored' from rs)='false','Recipients do not see that points were given';
  assert (select s->'entries'->'challenge'->>'rank' from rs) is null,'Recipients do not see their own rank';
  assert (select (s->'entries'->'challenge'->>'points')::integer from rs)=0,'Recipients do not see their own points';
end $$;
-- Eieren ser alt.
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000001',true);
create temp table op as select public.get_luke_participants('hc-test') p;
do $$ begin
  assert (select coalesce(max((x->>'points')::integer),0) from op,jsonb_array_elements(p->'participants') q,jsonb_array_elements(q->'scores') x where x->>'block'='challenge')=0,'Given points do not count before the day is over, not even for the owner';
  assert (select count(*) from op,jsonb_array_elements(p->'participants') q,jsonb_array_elements(q->'entries') x where x->>'block'='challenge' and x->>'score'='70')=1,'Owner sees the given score on the entry';
  assert (select count(*) from op,jsonb_array_elements(p->'participants') q,jsonb_array_elements(q->'entries') x where x->>'block'='challenge' and x->>'rank' is not null)=2,'Owner sees the ranks';
end $$;
rollback;
select 'Hidden challenge scores: recipients see no points, ranks or scored flag before the day is over; the owner sees them on the entries, but they do not count anywhere until the day is over' as result;
