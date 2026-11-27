begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000007','avatar-colors@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000007',true);
select public.set_luke_avatar('{"character":"penguin","sweater":"knit","color":"rose","hatColor":"black","scarf":"kerchief","glasses":"none","hat":"beret"}'::jsonb);
do $$ begin
  assert (select avatar->>'color' from public.luke_profiles where user_id=auth.uid())='rose','Neckwear color not saved';
  assert (select avatar->>'hatColor' from public.luke_profiles where user_id=auth.uid())='black','Headwear color not saved';
end $$;
select public.set_luke_avatar('{"character":"santa","sweater":"stripes","color":"berry","scarf":"ice","glasses":"round","hat":"tophat"}'::jsonb);
do $$ begin
  assert (select avatar ? 'hatColor' from public.luke_profiles where user_id=auth.uid())=false,'Old avatar unexpectedly changed';
end $$;
do $$ begin
  perform public.set_luke_avatar('{"character":"santa","sweater":"knit","color":"berry","hatColor":"invalid","scarf":"none","glasses":"none","hat":"none"}'::jsonb);
  raise exception 'Invalid headwear color was accepted';
exception when others then
  if sqlerrm='Invalid headwear color was accepted' then raise; end if;
end $$;
reset role;
rollback;
select 'Independent avatar colors, old profiles and invalid color checks OK' as result;
