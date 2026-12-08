-- Tidsquiz med 3 sekunders nedtelling (v516): klokka på telefonen starter ca. 3,5 s etter at tjeneren registrerte starten.
-- Quizen regnes derfor som ferdig først 10 s (før 5 s) etter fristen, så et svar helt på slutten aldri kommer etter at
-- quizen er avsluttet på tjeneren. Ellers uendret.
begin;
do $$
declare def text := pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  old text := $a$r.answered>=r.n or (r.lim is not null and r.started is not null and now()>r.started+make_interval(secs=>(r.lim+5)::float8))$a$;
begin
  if position(old in def)=0 then raise exception 'luke_score_rows har endret seg; oppdater migreringen.'; end if;
  execute replace(def,old,$a$r.answered>=r.n or (r.lim is not null and r.started is not null and now()>r.started+make_interval(secs=>(r.lim+10)::float8))$a$);
end $$;
revoke all on function public.luke_score_rows(text,integer) from public,anon,authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
