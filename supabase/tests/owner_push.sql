begin;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select ('af100000-0000-4000-8000-00000000000'||g)::uuid,'op'||g||'@example.invalid',now(),jsonb_build_object('name','Person '||g) from generate_series(1,3) g;
insert into public.luke_calendars(id,owner_id,document) values('op-test','af100000-0000-4000-8000-000000000001',jsonb_build_object('year',2026,'title','Testkalender','doors','[]'::jsonb));
insert into public.luke_members(calendar_id,user_id,joined_at) values('op-test','af100000-0000-4000-8000-000000000002',now());
select set_config('request.jwt.claim.sub','af100000-0000-4000-8000-000000000001',true);
select public.save_luke_push('https://push.example.invalid/owner','B'||repeat('x',86),repeat('y',22));
insert into public.luke_greetings(calendar_id,user_id,owner_id,day,body,revision,seen_revision,updated_at)
  values('op-test','af100000-0000-4000-8000-000000000002','af100000-0000-4000-8000-000000000001',3,'Takk!',1,0,now());
do $$ declare r jsonb; begin
  r:=public.luke_owner_push_targets('af100000-0000-4000-8000-000000000002','op-test','greeting',3);
  assert jsonb_array_length(r->'targets')=1 and r->>'name'='Person 2' and r->>'title'='Testkalender' and (r->>'badge')::integer=1,'Owner gets the greeting push: '||coalesce(r::text,'null');
  assert public.luke_owner_push_targets('af100000-0000-4000-8000-000000000002','op-test','greeting',3) is null,'At most one push per ten minutes';
  assert public.luke_owner_push_targets('af100000-0000-4000-8000-000000000002','op-test','challenge',3) is null,'No push without a new submission';
  assert public.luke_owner_push_targets('af100000-0000-4000-8000-000000000003','op-test','greeting',3) is null,'Non-members cannot trigger pushes';
  assert public.get_luke_owner_unseen()=1,'App badge counts unread greetings';
  perform public.luke_push_drop(array['https://push.example.invalid/owner']);
  assert not exists(select 1 from public.luke_push_subscriptions where endpoint='https://push.example.invalid/owner'),'Gone endpoints removed';
end $$;
rollback;
select 'Owner push: new greetings notify the owner once per ten minutes, members only, badge count' as result;
