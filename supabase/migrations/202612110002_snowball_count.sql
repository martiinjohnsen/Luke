-- Snøballkrig: to under halvparten av rutene i skjold og snøballer hver (3 × 3: 3, 4 × 4: 6, 5 × 5: 11), før 4, 7 og 12.
-- Bare innsending sjekker antallet; trekk som allerede er lagret, regnes som før (andel treff).
begin;
create or replace function public.luke_duel_count(p_block text,p_cfg jsonb) returns integer
language sql immutable set search_path='' as $$
  select case p_block
    when 'snowball' then (public.luke_snowball_size(p_cfg)*public.luke_snowball_size(p_cfg)-1)/2-1
    when 'duel' then case when p_cfg->>'cards' in ('3','4','5','6') then (p_cfg->>'cards')::integer else 5 end
    when 'load' then case when p_cfg->>'weights' in ('3','4','5') then (p_cfg->>'weights')::integer else 4 end
    else 1 end
$$;
revoke all on function public.luke_duel_count(text,jsonb) from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
