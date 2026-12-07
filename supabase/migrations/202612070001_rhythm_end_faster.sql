-- Rytme: farten øker til 6,3 rader i sekundet mot slutten (før 5,9). Mulige treff regnes likt som i appen.
begin;
create or replace function public.luke_rhythm_possible(p_seconds numeric) returns integer
language sql immutable set search_path='' as $$
  select greatest(1,floor(case when t<=a then 1.8*t+4.5*t*t/(2*a) else 1.8*a+4.5*a/2+6.3*(t-a) end)::integer)
  from (select greatest(1,greatest(1,p_seconds)-1) t,0.75*greatest(1,p_seconds) a) x
$$;
revoke all on function public.luke_rhythm_possible(numeric) from public,anon;
grant execute on function public.luke_rhythm_possible(numeric) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
