begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000011','avatar-colors@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000011',true);
select public.set_luke_avatar('{"character":"fox","sweater":"knit","color":"wine","hatColor":"lavender","scarf":"classic","glasses":"none","hat":"beanie"}'::jsonb);
do $$ begin
  assert (select avatar->>'hatColor' from public.luke_profiles where user_id=auth.uid())='lavender','New hat color was not saved';
end $$;
select public.set_luke_avatar('{"character":"santa","sweater":"knit","color":"silver","hatColor":"berry","scarf":"none","glasses":"none","hat":"santa"}'::jsonb);
do $$ begin
  begin
    perform public.set_luke_avatar('{"character":"santa","sweater":"knit","color":"neon","scarf":"none","glasses":"none","hat":"santa"}'::jsonb);
    raise exception 'Unknown color was accepted';
  exception when raise_exception then
    if sqlerrm='Unknown color was accepted' then raise; end if;
  end;
end $$;
reset role;
rollback;
select 'New avatar colors save, old colors stay valid, unknown colors are rejected' as result;
