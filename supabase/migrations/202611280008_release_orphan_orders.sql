-- Engangsopprydding: kjøp der alle mottakerne ble fjernet før 202611280007,
-- blir ledige igjen (som om de ble fjernet etter endringen).
begin;
do $$ declare o record; begin
  for o in select s.id from public.luke_share_orders s
    where s.status='paid' and s.emails is not null and s.link_token is null
      and not exists(select 1 from public.luke_invitation_recipients r where r.batch_id=coalesce(s.batch_id,s.id)) loop
    perform public.luke_release_share_order(o.id);
  end loop;
end $$;
commit;
