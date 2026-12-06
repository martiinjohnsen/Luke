-- Reaksjonstid: tidsgrensene følger antall figurer (6. des. 2026).
-- Før var det samme grenser uansett (170 ms = full fart, 750 ms = bunnen), så med 16 figurer fikk nesten alle bunnen:
-- det tar tid å finne riktig figur. Nå (n = antall figurer):
--   full fart ved 170 ms + 18,7 ms per ekstra figur (16 figurer: 450 ms),
--   bunnen (1/4) ved 750 ms + 50 ms per ekstra figur (16 figurer: 1,5 s), rett linje imellom.
-- Én figur er som før.
begin;

create or replace function public.luke_reaction_perf(p_ms numeric,p_count text) returns numeric
language sql immutable set search_path='' as $$
  select 0.25+0.75*least(1,greatest(0,(lo-p_ms/1000)/(lo-hi)))
  from (select 0.17+(n-1)*0.28/15 hi,0.75+(n-1)*0.05 lo
    from (select case when p_count ~ '^[0-9]{1,2}$' then greatest(1,p_count::numeric) else 1 end n) k) x
$$;
revoke all on function public.luke_reaction_perf(numeric,text) from public,anon,authenticated;

do $$
declare def text := pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  old text := $a$then 0.25+0.75*least(1,greatest(0,(0.75-(r.value->>'ms')::numeric/1000)/0.58))$a$;
begin
  if position(old in def)=0 then raise exception 'luke_score_rows har endret seg; oppdater migreringen.'; end if;
  execute replace(def,old,$a$then public.luke_reaction_perf((r.value->>'ms')::numeric,r.cfg->>'count')$a$);
end $$;
revoke all on function public.luke_score_rows(text,integer) from public,anon,authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
