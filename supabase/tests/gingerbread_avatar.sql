begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000005','gingerbread@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000005',true);
select public.set_luke_avatar('{"character":"gingerbread","sweater":"knit","color":"berry","scarf":"none","glasses":"none","hat":"tophat"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='gingerbread','Gingerbread avatar was not saved';
  assert (select avatar->>'hat' from public.luke_profiles where user_id=auth.uid())='tophat','Top hat was not saved';
end $$;
select public.set_luke_avatar('{"character":"polar_bear","sweater":"stripes","color":"forest","scarf":"berry","glasses":"none","hat":"beanie"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='polar_bear','Polar bear avatar was not saved';
end $$;
select public.set_luke_avatar('{"character":"penguin","sweater":"stars","color":"navy","scarf":"ice","glasses":"round","hat":"santa"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='penguin','Penguin avatar was not saved';
end $$;
reset role;
rollback;
select 'Gingerbread, polar bear, penguin and top hat save OK' as result;
