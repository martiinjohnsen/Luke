begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('ac000000-0000-4000-8000-000000000001','remove-owner@example.invalid',now()),
 ('ac000000-0000-4000-8000-000000000002','remove-other@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values ('remove-test','ac000000-0000-4000-8000-000000000001','{"year":2020,"doors":[]}'::jsonb);
insert into public.luke_share_orders(id,owner_id,calendar_id,kind,amount,status,livemode,paid_at) values
 ('ac000000-0000-4000-8000-0000000000a1','ac000000-0000-4000-8000-000000000001','remove-test','person',1900,'paid',(select livemode from public.luke_billing_config),now()),
 ('ac000000-0000-4000-8000-0000000000a2','ac000000-0000-4000-8000-000000000001','remove-test','person',1900,'paid',(select livemode from public.luke_billing_config),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000002',true);
do $$ begin
  begin perform public.remove_luke_share_order('ac000000-0000-4000-8000-0000000000a1'); raise exception 'stranger removed';
  exception when others then if sqlerrm='stranger removed' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000001',true);
select public.create_luke_paid_invitation('ac000000-0000-4000-8000-0000000000a2','["x@example.invalid"]'::jsonb,'');
do $$ begin
  begin perform public.remove_luke_share_order('ac000000-0000-4000-8000-0000000000a2'); raise exception 'used order removed';
  exception when others then if sqlerrm='used order removed' then raise; end if; end;
  perform public.remove_luke_share_order('ac000000-0000-4000-8000-0000000000a1');
  assert jsonb_array_length(public.get_luke_share_orders('remove-test'))=1,'Removed order is hidden';
  begin perform public.create_luke_paid_invitation('ac000000-0000-4000-8000-0000000000a1','["y@example.invalid"]'::jsonb,''); raise exception 'removed order reused';
  exception when others then if sqlerrm='removed order reused' then raise; end if; end;
end $$;
reset role;
do $$ begin
  assert (select removed_at is not null and emails='[]'::jsonb from public.luke_share_orders where id='ac000000-0000-4000-8000-0000000000a1'),'Removed order is kept, marked used';
  perform public.luke_release_share_order('ac000000-0000-4000-8000-0000000000a1');
  assert (select emails='[]'::jsonb from public.luke_share_orders where id='ac000000-0000-4000-8000-0000000000a1'),'Release never revives a removed order';
end $$;
rollback;
select 'Unused purchases can be removed by the owner and never come back' as result;
