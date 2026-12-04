begin;
insert into auth.users(id,email,email_confirmed_at) values ('b0000000-0000-4000-8000-000000000001','th1@example.invalid',now()),('b0000000-0000-4000-8000-000000000002','th2@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert public.luke_theme()->>'theme'='auto','Default is automatic';
  assert public.luke_theme('dark')->>'theme'='dark','The choice is saved';
  begin perform public.luke_theme('blue'); raise exception 'accepted'; exception when raise_exception then if sqlerrm='accepted' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert public.luke_theme()->>'theme'='auto','Another user keeps the default';
  assert (select count(*) from public.luke_theme_settings)=0,'Users only see their own setting';
end $$;
rollback;
select 'Theme settings: saved per account, automatic by default' as result;
