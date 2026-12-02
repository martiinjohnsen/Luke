begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('ad000000-0000-4000-8000-000000000001','us-owner@example.invalid',now()),
 ('ad000000-0000-4000-8000-000000000002','us-mail@example.invalid',now()),
 ('ad000000-0000-4000-8000-000000000003','us-link@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values ('us-test','ad000000-0000-4000-8000-000000000001','{"year":2020,"doors":[]}'::jsonb);
insert into public.luke_share_orders(id,owner_id,calendar_id,kind,amount,status,livemode,paid_at) values
 ('ad000000-0000-4000-8000-0000000000a1','ad000000-0000-4000-8000-000000000001','us-test','person',1900,'paid',(select livemode from public.luke_billing_config),now()),
 ('ad000000-0000-4000-8000-0000000000a2','ad000000-0000-4000-8000-000000000001','us-test','group',2900,'paid',(select livemode from public.luke_billing_config),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000001',true);
-- Samme kjøp kan både sendes på e-post og deles som lenke, i begge rekkefølger.
select set_config('test.mail',(public.create_luke_paid_invitation('ad000000-0000-4000-8000-0000000000a1','["us-mail@example.invalid"]'::jsonb,''))->>'token',true);
select set_config('test.plink',(public.create_luke_share_link('ad000000-0000-4000-8000-0000000000a1'))->>'linkToken',true);
select set_config('test.glink',(public.create_luke_share_link('ad000000-0000-4000-8000-0000000000a2'))->>'linkToken',true);
do $$ begin
  assert (public.create_luke_paid_invitation('ad000000-0000-4000-8000-0000000000a2','["a@example.invalid","b@example.invalid"]'::jsonb,''))->>'token' is not null,'A group link order can also be sent by email';
  assert not (select x from jsonb_array_elements(public.get_luke_share_orders('us-test')) x where x->>'id'='ad000000-0000-4000-8000-0000000000a1')->>'used' = 'true','Unused before anyone accepts';
end $$;
-- Lenken brukes først: e-postmottakeren kommer ikke inn.
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000003',true);
do $$ begin assert public.accept_luke_invite(current_setting('test.plink'))='us-test','The link opens the calendar'; end $$;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000002',true);
do $$ declare ok boolean:=false; begin
  begin perform public.accept_luke_invite(current_setting('test.mail')); exception when others then ok:=sqlerrm like '%allerede tatt i bruk%'; end;
  assert ok,'The email invitation cannot be used after the one-time link was taken';
end $$;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000001',true);
do $$ declare inv jsonb:=public.get_luke_invitations('us-test'); begin
  assert (select x from jsonb_array_elements(public.get_luke_share_orders('us-test')) x where x->>'id'='ad000000-0000-4000-8000-0000000000a1')->>'used'='true','The person order is used';
  assert exists(select 1 from jsonb_array_elements(inv) i where i->>'email'='us-link@example.invalid' and (i->>'hasAccess')::boolean),'The link user is listed as a person invitation';
  assert (select jsonb_array_length(i->'members') from jsonb_array_elements(inv) i where i->>'link'='true')=0,'The group link lists only its own members';
end $$;
-- Fjern personen: blokkert, kjøpet blir ledig med en ny lenke, og eieren kan angre blokkeringen.
select public.revoke_luke_invitation('us-test','us-link@example.invalid');
do $$ declare inv jsonb:=public.get_luke_invitations('us-test'); begin
  assert (select x->>'linkToken' from jsonb_array_elements(public.get_luke_share_orders('us-test')) x where x->>'id'='ad000000-0000-4000-8000-0000000000a1')<>current_setting('test.plink'),'The one-time link is renewed';
  assert (select x from jsonb_array_elements(public.get_luke_share_orders('us-test')) x where x->>'id'='ad000000-0000-4000-8000-0000000000a1')->>'used'='false','The order is free again';
  assert exists(select 1 from jsonb_array_elements(inv) i where i->>'blocked'='true' and i->>'email'='us-link@example.invalid'),'The removed account is listed as blocked';
end $$;
select set_config('test.plink2',(select x->>'linkToken' from jsonb_array_elements(public.get_luke_share_orders('us-test')) x where x->>'id'='ad000000-0000-4000-8000-0000000000a1'),true);
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000003',true);
do $$ declare ok boolean:=false; begin
  begin perform public.accept_luke_invite(current_setting('test.glink')); exception when others then ok:=sqlerrm like '%trukket tilbake%'; end;
  assert ok,'A blocked account cannot rejoin via a link';
end $$;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000001',true);
select public.unblock_luke_account('us-test','us-link@example.invalid');
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000003',true);
do $$ begin assert public.accept_luke_invite(current_setting('test.glink'))='us-test','After undo the account can join again'; end $$;
-- E-postmottakeren kan nå ta imot (engangslenken er ledig igjen).
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000002',true);
do $$ declare ok boolean:=false; begin
  assert public.accept_luke_invite(current_setting('test.mail'))='us-test','The email recipient can accept when the order is free';
  select true into ok;
end $$;
select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-000000000003',true);
do $$ declare ok boolean:=false; begin
  begin perform public.accept_luke_invite(current_setting('test.plink2')); exception when others then ok:=sqlerrm like '%allerede brukt%'; end;
  assert ok,'The renewed one-time link is blocked once the email invitation is accepted';
end $$;
reset role;
rollback;
select 'Unified sharing: email and link on one order, one-time rule across both, blocked accounts with undo' as result;
