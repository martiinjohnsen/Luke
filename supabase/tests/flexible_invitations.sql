begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('ab000000-0000-4000-8000-000000000001','flex-owner@example.invalid',now()),
 ('ab000000-0000-4000-8000-000000000002','other-account@example.invalid',now()),
 ('ab000000-0000-4000-8000-000000000003','third@example.invalid',now()),
 ('ab000000-0000-4000-8000-000000000004','fourth@example.invalid',now()),
 ('ab000000-0000-4000-8000-000000000005','fifth@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values ('flex-test','ab000000-0000-4000-8000-000000000001','{"year":2020,"doors":[]}'::jsonb);
insert into public.luke_share_orders(id,owner_id,calendar_id,kind,amount,status,livemode,paid_at) values
 ('ab000000-0000-4000-8000-0000000000a1','ab000000-0000-4000-8000-000000000001','flex-test','person',1900,'paid',(select livemode from public.luke_billing_config),now()),
 ('ab000000-0000-4000-8000-0000000000a2','ab000000-0000-4000-8000-000000000001','flex-test','group',2900,'paid',(select livemode from public.luke_billing_config),now()),
 ('ab000000-0000-4000-8000-0000000000a3','ab000000-0000-4000-8000-000000000001','flex-test','group',2900,'paid',(select livemode from public.luke_billing_config),now());
set local role authenticated;

-- 1. Enkeltperson sendt til feil adresse; mottakeren kobler den til sin egen konto.
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
select set_config('test.person',(public.create_luke_paid_invitation('ab000000-0000-4000-8000-0000000000a1','["wrong@example.invalid"]'::jsonb,'Hei'))->>'token',true);
select set_config('test.group',(public.create_luke_paid_invitation('ab000000-0000-4000-8000-0000000000a2','["a@example.invalid","b@example.invalid"]'::jsonb,''))->>'token',true);
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000002',true);
do $$ begin
  begin perform public.accept_luke_invite(current_setting('test.person')); raise exception 'mismatch accepted';
  exception when others then if sqlerrm='mismatch accepted' then raise; end if; end;
  assert public.rebind_luke_invite(current_setting('test.person'))='flex-test','Rebind returns the calendar';
  assert public.accept_luke_invite(current_setting('test.person'))='flex-test','Rebound account can open it again';
  begin perform public.rebind_luke_invite(current_setting('test.group')); raise exception 'group rebound';
  exception when others then if sqlerrm='group rebound' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000003',true);
do $$ begin
  begin perform public.rebind_luke_invite(current_setting('test.person')); raise exception 'claimed invite stolen';
  exception when others then if sqlerrm='claimed invite stolen' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
do $$ declare inv jsonb; begin
  inv:=public.get_luke_invitations('flex-test');
  assert exists(select 1 from jsonb_array_elements(inv) e where e->>'email'='other-account@example.invalid' and (e->>'hasAccess')::boolean),'Owner sees the new address';
  assert not exists(select 1 from jsonb_array_elements(inv) e where e->>'email'='wrong@example.invalid'),'Old address is gone';
end $$;
reset role;
do $$ begin
  assert (select emails->>0 from public.luke_share_orders where id='ab000000-0000-4000-8000-0000000000a1')='other-account@example.invalid','Order shows the new address';
end $$;
set local role authenticated;


-- 2. Eier endrer e-post: den gamle mister tilgang, ny lenke virker for den nye.
do $$ begin
  perform set_config('test.changed',(public.change_luke_share_email('ab000000-0000-4000-8000-0000000000a1','third@example.invalid'))->>'token',true);
  assert current_setting('test.changed')<>current_setting('test.person'),'A new link is created';
end $$;
reset role;
do $$ begin
  assert not exists(select 1 from public.luke_members where calendar_id='flex-test' and user_id='ab000000-0000-4000-8000-000000000002'),'Old address loses access';
end $$;
set local role authenticated;

select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000002',true);
do $$ begin
  begin perform public.accept_luke_invite(current_setting('test.person')); raise exception 'old link works';
  exception when others then if sqlerrm='old link works' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000003',true);
select public.accept_luke_invite(current_setting('test.changed'));

-- 3. Fjerner eier mottakeren, blir kjøpet ledig igjen.
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
select public.revoke_luke_invitation('flex-test','third@example.invalid');
reset role;
do $$ begin
  assert (select emails is null from public.luke_share_orders where id='ab000000-0000-4000-8000-0000000000a1'),'Order is released';
end $$;
set local role authenticated;
do $$ begin
  assert public.create_luke_paid_invitation('ab000000-0000-4000-8000-0000000000a1','["fourth@example.invalid"]'::jsonb,'')->>'token'<>current_setting('test.changed'),'Released order can be shared again';
end $$;

-- 4. Gruppekjøp som lenke.
do $$ declare o jsonb; begin
  o:=public.create_luke_share_link('ab000000-0000-4000-8000-0000000000a3');
  perform set_config('test.link',o->>'linkToken',true);
  assert (o->>'linkActive')::boolean,'Link starts active';
  begin perform public.create_luke_share_link('ab000000-0000-4000-8000-0000000000a1'); raise exception 'person link';
  exception when others then if sqlerrm='person link' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000005',true);
select public.accept_luke_invite(current_setting('test.link'));
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
select public.set_luke_share_link_active('ab000000-0000-4000-8000-0000000000a3',false);
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000004',true);
do $$ begin
  begin perform public.accept_luke_invite(current_setting('test.link')); raise exception 'inactive link works';
  exception when others then if sqlerrm='inactive link works' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
reset role;
do $$ begin
  assert exists(select 1 from public.luke_members where calendar_id='flex-test' and user_id='ab000000-0000-4000-8000-000000000005'),'Inactive link keeps members';
end $$;
set local role authenticated;
do $$ declare inv jsonb; begin
  inv:=public.get_luke_invitations('flex-test');
  assert exists(select 1 from jsonb_array_elements(inv) e where (e->>'link')::boolean and (e->>'count')::integer=1 and not (e->>'active')::boolean),'Owner sees the link with one member';
  perform public.revoke_luke_share_link('ab000000-0000-4000-8000-0000000000a3');
end $$;
reset role;
do $$ begin
  assert not exists(select 1 from public.luke_members where calendar_id='flex-test' and user_id='ab000000-0000-4000-8000-000000000005'),'Removing the link removes its members';
  assert (select link_token is null and emails is null from public.luke_share_orders where id='ab000000-0000-4000-8000-0000000000a3'),'Link order is released';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000005',true);
do $$ begin
  begin perform public.accept_luke_invite(current_setting('test.link')); raise exception 'removed link works';
  exception when others then if sqlerrm='removed link works' then raise; end if; end;
end $$;
-- En fjernet konto slipper ikke inn via en lenke.
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
select set_config('test.link2',(public.create_luke_share_link('ab000000-0000-4000-8000-0000000000a3'))->>'linkToken',true);
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000002',true);
do $$ begin
  begin perform public.accept_luke_invite(current_setting('test.link2')); raise exception 'revoked account joined';
  exception when others then if sqlerrm='revoked account joined' then raise; end if; end;
end $$;
reset role;
rollback;
select 'Rebinding, email changes, released purchases and share links OK' as result;
