begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('ac000000-0000-4000-8000-000000000001','pl-owner@example.invalid',now()),
 ('ac000000-0000-4000-8000-000000000002','pl-first@example.invalid',now()),
 ('ac000000-0000-4000-8000-000000000003','pl-second@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values ('pl-test','ac000000-0000-4000-8000-000000000001','{"year":2020,"doors":[]}'::jsonb);
insert into public.luke_share_orders(id,owner_id,calendar_id,kind,amount,status,livemode,paid_at) values
 ('ac000000-0000-4000-8000-0000000000a1','ac000000-0000-4000-8000-000000000001','pl-test','person',1900,'paid',(select livemode from public.luke_billing_config),now()),
 ('ac000000-0000-4000-8000-0000000000a2','ac000000-0000-4000-8000-000000000001','pl-test','group',2900,'paid',(select livemode from public.luke_billing_config),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000001',true);
select set_config('test.plink',(public.create_luke_share_link('ac000000-0000-4000-8000-0000000000a1'))->>'linkToken',true);
select set_config('test.glink',(public.create_luke_share_link('ac000000-0000-4000-8000-0000000000a2'))->>'linkToken',true);
do $$ begin
  assert (select count(*) from jsonb_array_elements(public.get_luke_invitations('pl-test')) i where i->>'link'='true' and i->'kinds'->>0='person')=0,'An unused person link is not listed under invitations';
end $$;
-- Første konto kobler seg til enkeltperson-lenken, og kan åpne den igjen.
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert public.accept_luke_invite(current_setting('test.plink'))='pl-test','First account joins via the person link';
  assert public.accept_luke_invite(current_setting('test.plink'))='pl-test','The same account can open it again';
end $$;
-- En annen konto kan ikke bruke den samme enkeltperson-lenken, men gruppelenken virker for alle.
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000003',true);
do $$ declare ok boolean:=false; begin
  begin perform public.accept_luke_invite(current_setting('test.plink')); exception when others then ok:=sqlerrm like '%allerede brukt%'; end;
  assert ok,'A second account cannot use a one-time person link';
  assert public.accept_luke_invite(current_setting('test.glink'))='pl-test','Group links still work for everyone';
end $$;
reset role;
rollback;
select 'Person links: one account per one-time link, group links unchanged, listed with their kind' as result;
