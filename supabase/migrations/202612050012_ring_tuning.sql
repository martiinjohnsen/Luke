-- Trykk: lavere toppfart (høyst dobbelt så fort, 2,5 % per vending) og ballen kommer lenger unna jo fortere streken går
-- (snitt 80 grader, opptil 120). Mulige treff regnes med samme snittavstand som appen. Eksisterende data er uendret.
begin;
create or replace function public.luke_ring_possible(p_seconds numeric) returns integer
language sql immutable set search_path='' as $$
  select greatest(1,count(*))::integer from (
    select sum(80*(0.5+0.5*least(2,1+0.025*k))/(120*least(2,1+0.025*k))) over(order by k) t from generate_series(0,3000) k
  ) x where x.t<=greatest(1,p_seconds)
$$;
revoke all on function public.luke_ring_possible(numeric) from public,anon;
grant execute on function public.luke_ring_possible(numeric) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
