begin;
insert into auth.users(id,email,email_confirmed_at) values('af200000-0000-4000-8000-000000000001','ts1@example.invalid',now()),('af200000-0000-4000-8000-000000000002','ts2@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('ts-test','af200000-0000-4000-8000-000000000001',jsonb_build_object('year',2026,'doors','[]'::jsonb));
insert into public.luke_entries(calendar_id,user_id,day,block,value) values('ts-test','af200000-0000-4000-8000-000000000002',2,'tower','{"count":2}');
select set_config('request.jwt.claim.sub','af200000-0000-4000-8000-000000000002',true);
do $$ begin
  -- Feil antall gaver: lagres ikke.
  perform public.save_luke_tower_stack('ts-test',2,'[[0,0,1,1],[0,0,1,1,0.5,0.5,1]]');
  assert not (select value ? 'stack' from public.luke_entries where calendar_id='ts-test'),'Stack must match the count';
  perform public.save_luke_tower_stack('ts-test',2,'[[0,0,1,1],[0,0,1,1,0.5,0.5,1],[0.1,0,0.9,1,0.5,0.5,1]]');
  assert (select jsonb_array_length(value->'stack')=3 and (value->>'count')::integer=2 from public.luke_entries where calendar_id='ts-test'),'Stack saved with the result';
  begin perform public.save_luke_tower_stack('ts-test',2,'[["x"]]'); raise exception 'should fail';
  exception when others then assert sqlerrm='Ugyldig tårn.','Invalid stacks rejected: '||sqlerrm; end;
end $$;
rollback;
select 'Tower stack: saved with the result when the height matches, invalid input rejected' as result;
