-- «Fjern kjøpet»: eier kan fjerne et ubrukt kjøp (eller en ufullført betaling).
-- Kjøpet slettes ikke (regnskap og Stripe-avstemming), men skjules og markeres
-- som brukt (emails='[]'), slik at ingen gjenbruksvei kan hente det fram igjen.
begin;
alter table public.luke_share_orders add column if not exists removed_at timestamptz;

create or replace function public.luke_release_share_order(p_order_id uuid) returns void
language sql security definer set search_path='' as $$
  update public.luke_share_orders set emails=null,message='',batch_id=gen_random_uuid(),link_token=null,link_active=false
    where id=p_order_id and removed_at is null;
$$;

create or replace function public.get_luke_share_orders(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); result jsonb;
begin
  if not exists(select 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid) then
    raise exception 'Bare avsender kan se delingskjøp.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(public.luke_share_order_json(o) order by created_at desc),'[]') into result
    from public.luke_share_orders o where calendar_id=p_calendar_id and owner_id=uid and removed_at is null
      and livemode=(select b.livemode from public.luke_billing_config b where singleton);
  return result;
end $$;

create or replace function public.remove_luke_share_order(p_order_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  perform 1 from public.luke_calendars c join public.luke_share_orders s on s.calendar_id=c.id
    where s.id=p_order_id and c.owner_id=uid and s.owner_id=uid for update of c;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders where id=p_order_id for update;
  if o.removed_at is not null then return; end if;
  if not (o.status='pending' or (o.status='paid' and o.emails is null and o.link_token is null)) then
    raise exception 'Bare et kjøp som ikke er i bruk, kan fjernes. Trekk tilbake invitasjonene først.' using errcode='42501'; end if;
  update public.luke_share_orders set removed_at=now(),emails='[]'::jsonb where id=o.id;
  perform public.luke_invitation_changed(o.calendar_id);
end $$;

revoke all on function public.luke_release_share_order(uuid),public.get_luke_share_orders(text),public.remove_luke_share_order(uuid) from public,anon,authenticated;
grant execute on function public.get_luke_share_orders(text),public.remove_luke_share_order(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
