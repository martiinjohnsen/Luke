begin;
insert into auth.users(id,email) values ('fa000000-0000-4000-8000-000000000008','avatar-women@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','fa000000-0000-4000-8000-000000000008',true);
select public.set_luke_avatar('{"character":"mrs_claus","sweater":"knit","color":"rose","hatColor":"berry","scarf":"bow","glasses":"none","hat":"santa"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='mrs_claus','Nissekvinne was not saved';
end $$;
select public.set_luke_avatar('{"character":"elf_woman","sweater":"knit","color":"forest","hatColor":"gold","scarf":"classic","glasses":"none","hat":"beanie"}'::jsonb);
do $$ begin
  assert (select avatar->>'character' from public.luke_profiles where user_id=auth.uid())='elf_woman','Alvekvinne was not saved';
end $$;
do $$ begin
  perform public.set_luke_avatar('{"character":"unknown","sweater":"knit","color":"berry","hatColor":"berry","scarf":"none","glasses":"none","hat":"none"}'::jsonb);
  raise exception 'Unknown figure was accepted';
exception when others then
  if sqlerrm='Unknown figure was accepted' then raise; end if;
end $$;
reset role;
rollback;
select 'Female figures save and unknown figures are rejected' as result;
