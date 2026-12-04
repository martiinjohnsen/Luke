begin;
-- Bare meningsfull i desember (en dag som pågår); ellers hoppes kontrollene over.
insert into auth.users(id,email,email_confirmed_at) select ('ad100000-0000-4000-8000-00000000000'||g)::uuid,'op'||g||'@example.invalid',now() from generate_series(1,5) g;
insert into public.luke_calendars(id,owner_id,document,created_at) values ('op-test','ad100000-0000-4000-8000-000000000001',
  jsonb_build_object('year',extract(year from now() at time zone 'Europe/Oslo')::integer,'doors',jsonb_build_array(jsonb_build_object('day',greatest(1,public.luke_available_day(extract(year from now() at time zone 'Europe/Oslo')::integer)),'kind','message','title','','body','','rps',jsonb_build_object('maxScore',100)))),now()-interval '60 days');
insert into public.luke_members(calendar_id,user_id,joined_at) select 'op-test',('ad100000-0000-4000-8000-00000000000'||g)::uuid,now()-interval '60 days' from generate_series(2,5) g;
insert into public.luke_pair_overrides(calendar_id,day,block,user_id,partner) select 'op-test',greatest(1,public.luke_available_day(extract(year from now() at time zone 'Europe/Oslo')::integer)),'rps',a::uuid,b::uuid from (values
 ('ad100000-0000-4000-8000-000000000002','ad100000-0000-4000-8000-000000000003'),('ad100000-0000-4000-8000-000000000003','ad100000-0000-4000-8000-000000000002'),
 ('ad100000-0000-4000-8000-000000000004','ad100000-0000-4000-8000-000000000005'),('ad100000-0000-4000-8000-000000000005','ad100000-0000-4000-8000-000000000004')) v(a,b);
-- 2 og 4 har valgt; partnerne 3 og 5 har ikke.
insert into public.luke_entries(calendar_id,user_id,day,block,value) select 'op-test',u::uuid,greatest(1,public.luke_available_day(extract(year from now() at time zone 'Europe/Oslo')::integer)),'rps',v::jsonb from (values
 ('ad100000-0000-4000-8000-000000000002','{"choice":"rock"}'),('ad100000-0000-4000-8000-000000000004','{"choice":"paper"}')) x(u,v);
create temp table op_day as select public.luke_available_day(extract(year from now() at time zone 'Europe/Oslo')::integer) d,public.luke_member_card('ad100000-0000-4000-8000-000000000003')->>'name' n3;
grant select on op_day to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','ad100000-0000-4000-8000-000000000001',true);
do $$ declare d integer:=(select d from op_day); r jsonb; begin
  if d<1 then return; end if;
  select x into r from jsonb_array_elements(public.get_luke_owner_live('op-test',d)->'live') x where x->>'user'='ad100000-0000-4000-8000-000000000002';
  assert (r->>'waiting')::boolean,'Waiting while the own partner has not chosen';
  assert r->'points'='null'::jsonb and r->'partnerChoice'='null'::jsonb,'No result from a reserve partner during the day';
  assert r->>'partner' is not distinct from (select n3 from op_day),'The fixed partner is shown, not the reserve';
end $$;
rollback;
select 'Owner live partner: the fixed partner is shown during the day, a reserve only when the day is over' as result;
