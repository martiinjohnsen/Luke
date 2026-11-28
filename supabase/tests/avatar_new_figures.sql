begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000009','avatar-new-figures@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000009',true);
select public.set_luke_avatar('{"character":"fox","sweater":"knit","color":"berry","hatColor":"berry","scarf":"bell","glasses":"none","hat":"starband"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='fox','Fox was not saved';
end $$;
select public.set_luke_avatar('{"character":"angel","sweater":"knit","color":"gold","hatColor":"gold","scarf":"lights","glasses":"none","hat":"halo"}'::jsonb);
select public.set_luke_avatar('{"character":"santa_kid","sweater":"knit","color":"forest","hatColor":"forest","scarf":"medal","glasses":"none","hat":"treehat"}'::jsonb);
do $$ begin
  assert (select avatar->>'hat' from public.luke_profiles where user_id=auth.uid())='treehat','Tree hat was not saved';
  assert (select avatar->>'scarf' from public.luke_profiles where user_id=auth.uid())='medal','Medal was not saved';
end $$;
-- Older six-field avatars without hatColor remain valid.
select public.set_luke_avatar('{"character":"elf_woman","sweater":"stars","color":"rose","scarf":"thin","glasses":"round","hat":"wintercap"}'::jsonb);
do $$ begin
  perform public.set_luke_avatar('{"character":"dragon","sweater":"knit","color":"berry","hatColor":"berry","scarf":"none","glasses":"none","hat":"none"}'::jsonb);
  raise exception 'Unknown figure was accepted';
exception when others then
  if sqlerrm='Unknown figure was accepted' then raise; end if;
end $$;
do $$ begin
  perform public.set_luke_avatar('{"character":"fox","sweater":"knit","color":"berry","hatColor":"berry","scarf":"necklace","glasses":"none","hat":"none"}'::jsonb);
  raise exception 'Unknown neckwear was accepted';
exception when others then
  if sqlerrm='Unknown neckwear was accepted' then raise; end if;
end $$;
reset role;
rollback;
select 'New figures and accessories save, old avatars stay valid, unknown values are rejected' as result;
