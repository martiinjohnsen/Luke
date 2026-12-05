-- Trykk: avstanden til neste kule stopper på 3 ganger startavstanden (farten fortsatt opptil 4,8 ganger).
-- Rytme: farten øker til 5,9 rader i sekundet mot slutten. Mulige treff regnes likt som i appen. Eksisterende data er uendret.
begin;
create or replace function public.luke_ring_possible(p_seconds numeric) returns integer
language sql immutable set search_path='' as $$
  select greatest(1,count(*))::integer from (
    select sum(70*least(3,1+0.07*k)/(120*least(4.8,1+0.07*k))) over(order by k) t from generate_series(0,3000) k
  ) x where x.t<=greatest(1,p_seconds)
$$;
create or replace function public.luke_rhythm_possible(p_seconds numeric) returns integer
language sql immutable set search_path='' as $$
  select greatest(1,floor(case when t<=a then 1.8*t+4.1*t*t/(2*a) else 1.8*a+4.1*a/2+5.9*(t-a) end)::integer)
  from (select greatest(1,greatest(1,p_seconds)-1) t,0.75*greatest(1,p_seconds) a) x
$$;
revoke all on function public.luke_ring_possible(numeric),public.luke_rhythm_possible(numeric) from public,anon;
grant execute on function public.luke_ring_possible(numeric),public.luke_rhythm_possible(numeric) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
