begin;
insert into auth.users(id,email,email_confirmed_at) select ('ae000000-0000-4000-8000-00000000000'||g)::uuid,'st'||g||'@example.invalid',now() from generate_series(1,8) g;
insert into public.luke_calendars(id,owner_id,document,created_at) values ('st-test','ae000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"message","title":"","body":"","number":{"maxScore":100},"challenge":{"task":"Gjør noe","maxScore":100},"teams":{"count":6,"prizes":[20,10,0,0,0,0]}}]}'::jsonb,'2020-11-01');
insert into public.luke_members(calendar_id,user_id,joined_at) select 'st-test',('ae000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,8) g;
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
 ('st-test','ae000000-0000-4000-8000-000000000002',1,'challenge','{"text":"Hei"}','2020-12-01 12:00+01'),
 ('st-test','ae000000-0000-4000-8000-000000000003',1,'challenge','{"text":"Hallo"}','2020-12-01 12:00+01');
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000001',true);
create temp table st as select public.get_luke_teams('st-test',1) t;
do $$ begin
  assert (select (t->>'count')::integer from st)=6,'Six teams';
  assert (select count(distinct (x->>'team')::integer) from st,jsonb_array_elements(t->'members') x)=6,'Seven people spread over six teams';
  assert (select max((x->>'team')::integer) from st,jsonb_array_elements(t->'members') x)=5,'Team numbers 0 to 5';
  assert (select count(*) from public.luke_scores('st-test',1) where block='teams')=7,'Everyone gets a team row';
  assert jsonb_array_length(public.get_luke_unseen_entries())=2,'Owner sees two unseen challenge entries';
  assert (select bool_and(x->>'calendarId'='st-test' and (x->>'day')::integer=1) from jsonb_array_elements(public.get_luke_unseen_entries()) x),'Calendar and day are included';
end $$;
select public.see_luke_entries('st-test',1,array['ae000000-0000-4000-8000-000000000002'::uuid]);
do $$ begin
  assert jsonb_array_length(public.get_luke_unseen_entries())=1,'Seen entries are left out';
  assert (select x->>'userId' from jsonb_array_elements(public.get_luke_unseen_entries()) x)='ae000000-0000-4000-8000-000000000003','The unseen one is left';
end $$;
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert jsonb_array_length(public.get_luke_unseen_entries())=0,'Recipients get nothing';
end $$;
rollback;
select 'Six teams: count 6 gives teams 0 to 5; unseen challenge entries listed for the owner only' as result;
