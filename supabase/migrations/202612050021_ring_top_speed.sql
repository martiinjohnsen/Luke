-- Trykk: farten kan bli 4,8 ganger så høy (7 % per vending), mens avstanden til neste kule stopper på 3,8 ganger.
-- Mulige treff regnes likt som i appen. Eksisterende data er uendret.
begin;
create or replace function public.luke_ring_possible(p_seconds numeric) returns integer
language sql immutable set search_path='' as $$
  select greatest(1,count(*))::integer from (
    select sum(70*least(3.8,1+0.07*k)/(120*least(4.8,1+0.07*k))) over(order by k) t from generate_series(0,3000) k
  ) x where x.t<=greatest(1,p_seconds)
$$;
revoke all on function public.luke_ring_possible(numeric) from public,anon;
grant execute on function public.luke_ring_possible(numeric) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
