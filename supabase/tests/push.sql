begin;
insert into auth.users(id,email,email_confirmed_at) select ('af000000-0000-4000-8000-00000000000'||g)::uuid,'ph'||g||'@example.invalid',now() from generate_series(1,4) g;
insert into public.luke_calendars(id,owner_id,document,created_at) values('ph-test','af000000-0000-4000-8000-000000000001',jsonb_build_object('year',2026,'doors','[]'::jsonb),now());
insert into public.luke_members(calendar_id,user_id,joined_at) select 'ph-test',('af000000-0000-4000-8000-00000000000'||g)::uuid,now() from generate_series(2,3) g;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
select public.save_luke_push('https://push.example.invalid/a','B'||repeat('x',86),repeat('y',22));
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000004',true);
select public.save_luke_push('https://push.example.invalid/d','B'||repeat('x',86),repeat('y',22));
-- Bare eieren kan hente mottakerne.
do $$ begin
  begin perform public.luke_push_targets('ph-test',array['af000000-0000-4000-8000-000000000002'::uuid]); raise exception 'should fail';
  exception when others then assert sqlerrm='Bare eieren kan sende påminnelser.','Only editors can remind: '||sqlerrm; end;
end $$;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000001',true);
do $$ declare r jsonb; begin
  -- Ikke-medlemmer (4) tas ikke med; 3 har ikke varsler på.
  r:=public.luke_push_targets('ph-test',array['af000000-0000-4000-8000-000000000002','af000000-0000-4000-8000-000000000003','af000000-0000-4000-8000-000000000004']::uuid[]);
  assert jsonb_array_length(r->'targets')=1 and r->'targets'->0->>'endpoint'='https://push.example.invalid/a' and (r->>'missing')::integer=1,'Members with push get the reminder: '||r::text;
  r:=public.luke_push_targets('ph-test',array['af000000-0000-4000-8000-000000000002']::uuid[]);
  assert jsonb_array_length(r->'targets')=0 and (r->>'waiting')::integer=1,'At most one reminder every two hours: '||r::text;
  perform public.luke_push_gone('ph-test',array['https://push.example.invalid/a','https://push.example.invalid/d']);
  assert not exists(select 1 from public.luke_push_subscriptions where endpoint='https://push.example.invalid/a'),'Gone subscriptions are removed';
  assert exists(select 1 from public.luke_push_subscriptions where endpoint='https://push.example.invalid/d'),'Only members of the calendar';
end $$;
rollback;
select 'Push: subscriptions saved per device, reminders only from editors to members, two-hour limit, gone endpoints removed' as result;
