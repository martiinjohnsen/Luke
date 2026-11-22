begin;

-- A fully discounted share is an entitlement, not a Stripe payment.
alter table public.luke_share_orders
  add column if not exists discount_amount integer not null default 0,
  add column if not exists promotion_code text;
alter table public.luke_share_orders
  drop constraint if exists luke_share_orders_discount_valid;
alter table public.luke_share_orders
  add constraint luke_share_orders_discount_valid check (
    (discount_amount = 0 and promotion_code is null)
    or (discount_amount = amount and promotion_code = 'free-share-v1'
      and status = 'paid' and stripe_session_id is null and stripe_payment_intent is null)
  );

create or replace function public.luke_share_order_json(o public.luke_share_orders) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('id',o.id,'calendarId',o.calendar_id,'kind',o.kind,'amount',o.amount,
    'discountAmount',o.discount_amount,'status',o.status,'sessionId',o.stripe_session_id,
    'emails',o.emails,'message',o.message,'createdAt',o.created_at);
$$;

-- Only the authenticated server route may call this service-role function after
-- checking the code. Lock the calendar so simultaneous redeems reuse one order.
create or replace function public.redeem_luke_free_share(p_owner_id uuid,p_calendar_id text,p_kind text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o public.luke_share_orders;
begin
  if p_owner_id is null or p_kind not in ('person','group') then raise exception 'Ugyldig deling.'; end if;
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=p_owner_id for update;
  if not found then raise exception 'Bare avsender kan dele kalenderen.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders
    where owner_id=p_owner_id and calendar_id=p_calendar_id and kind=p_kind
      and promotion_code='free-share-v1' and status='paid' and emails is null
      and livemode=(select livemode from public.luke_billing_config where singleton)
    order by created_at limit 1;
  if not found then
    insert into public.luke_share_orders(owner_id,calendar_id,kind,amount,discount_amount,promotion_code,
      status,livemode,paid_at)
    values(p_owner_id,p_calendar_id,p_kind,case when p_kind='person' then 1900 else 2900 end,
      case when p_kind='person' then 1900 else 2900 end,'free-share-v1','paid',
      (select livemode from public.luke_billing_config where singleton),now()) returning * into o;
  end if;
  return public.luke_share_order_json(o);
end $$;

revoke all on function public.redeem_luke_free_share(uuid,text,text) from public,anon,authenticated;
grant execute on function public.redeem_luke_free_share(uuid,text,text) to service_role;
commit;
