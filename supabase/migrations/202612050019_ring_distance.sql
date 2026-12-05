-- Trykk: avstanden til neste kule øker like mye som farten (70 grader ved start), så tiden til å reagere er lik hele veien.
-- Mulige treff regnes likt som i appen. Eksisterende data er uendret.
begin;
create or replace function public.luke_ring_possible(p_seconds numeric) returns integer
language sql immutable set search_path='' as $$
  select greatest(1,count(*))::integer from (
    select sum(70*least(3,1+0.04*k)/(120*least(3,1+0.04*k))) over(order by k) t from generate_series(0,3000) k
  ) x where x.t<=greatest(1,p_seconds)
$$;
revoke all on function public.luke_ring_possible(numeric) from public,anon;
grant execute on function public.luke_ring_possible(numeric) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
