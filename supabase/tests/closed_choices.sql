begin;
insert into auth.users(id,email,email_confirmed_at) select ('ae000000-0000-4000-8000-00000000000'||g)::uuid,'cc'||g||'@example.invalid',now() from generate_series(1,4) g;
insert into public.luke_calendars(id,owner_id,document,created_at) values ('cc-test','ae000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"message","title":"","body":"","number":{"prompt":"x"},"collect":{"boxes":5},"either":{"question":"q","a":"A","b":"B"},"steal":{"maxScore":90}}]}'::jsonb,'2020-11-01');
insert into public.luke_members(calendar_id,user_id,joined_at) select 'cc-test',('ae000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,4) g;
insert into public.luke_entries(calendar_id,user_id,day,block,value,created_at) values
 ('cc-test','ae000000-0000-4000-8000-000000000002',1,'number','{"number":3}','2020-12-01 08:00+00');
set local role authenticated;
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000003',true);
do $$ declare b text; st jsonb; begin
  foreach b in array array['number','collect','either'] loop
    begin
      perform public.submit_luke_entry('cc-test',1,b,case b when 'number' then '{"number":2}' when 'collect' then '{"box":100}' else '{"choice":"a"}' end::jsonb);
      raise exception 'late % was accepted',b;
    exception when insufficient_privilege then null;
    end;
  end loop;
  -- Del eller stjel kan fortsatt gjøres etter at dagen er over.
  perform public.submit_luke_entry('cc-test',1,'steal','{"choice":"share"}');
  st:=public.get_luke_entries('cc-test',1);
  assert (st->>'closed')::boolean,'The day is closed';
  assert st->'numbers'->>'3'='1','The distribution is shown to someone who did not pick';
  assert (st->'scores'->'number'->>'done')::boolean and (st->'scores'->'number'->>'points')::integer=0,'Missed number is done with 0 points';
  assert (st->'scores'->'collect'->>'done')::boolean,'Missed collect is done';
  assert (st->'scores'->'either'->>'done')::boolean,'Missed either is done';
  assert st->'entries' ? 'steal','Late steal is stored';
end $$;
rollback;
select 'Closed choices: number, collect and either cannot be picked after the day, missed ones are done with 0 points' as result;
