begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000010','avatar-kids@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000010',true);
select public.set_luke_avatar('{"character":"angel_girl","sweater":"knit","color":"gold","hatColor":"gold","scarf":"none","glasses":"none","hat":"halo"}'::jsonb);
select public.set_luke_avatar('{"character":"santa_girl","sweater":"knit","color":"berry","hatColor":"berry","scarf":"bell","glasses":"none","hat":"santa"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='santa_girl','Santa girl was not saved';
end $$;
select public.set_luke_avatar('{"character":"angel","sweater":"knit","color":"gold","hatColor":"gold","scarf":"none","glasses":"none","hat":"halo"}'::jsonb);
reset role;
rollback;
select 'Angel girl and Santa girl save, earlier figures stay valid' as result;
