begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000006','accessories@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000006',true);
select public.set_luke_avatar('{"character":"penguin","sweater":"knit","color":"black","scarf":"kerchief","glasses":"none","hat":"beret"}'::jsonb);
do $$ begin
  assert (select avatar->>'color' from public.luke_profiles where user_id=auth.uid())='black','New color not saved';
  assert (select avatar->>'scarf' from public.luke_profiles where user_id=auth.uid())='kerchief','New neckwear not saved';
  assert (select avatar->>'hat' from public.luke_profiles where user_id=auth.uid())='beret','New headwear not saved';
end $$;
select public.set_luke_avatar('{"character":"santa","sweater":"stripes","color":"berry","scarf":"ice","glasses":"round","hat":"tophat"}'::jsonb);
do $$ begin
  assert (select avatar->>'scarf' from public.luke_profiles where user_id=auth.uid())='ice','Legacy avatar not saved';
end $$;
reset role;
rollback;
select 'New avatar accessories and legacy values save OK' as result;
