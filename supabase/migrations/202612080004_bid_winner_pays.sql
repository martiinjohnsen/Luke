-- Kjøp potten (8. des. 2026): vinneren kjøper potten, så budet trekkes også fra vinneren.
-- Potten 100 og budet 150 gir 100 - 150 = -50. Før fikk vinneren hele potten uten å betale.
-- Deles potten (likt høyeste bud), får hver sin del av potten minus sitt eget bud.
-- De som taper, mister budet sitt som før. Poengene regnes på nytt, også for dager som er spilt.
-- Endres i gjeldende definisjon av luke_score_rows.
begin;
do $$
declare def text := pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  pairs text[][] := array[
    array[$a$when g.counted and g.bid=g.top then round(public.luke_score_setting(doors.d->'bid'->>'maxScore',100)::numeric/g.n_top)::integer$a$,
          $a$when g.counted and g.bid=g.top then round(public.luke_score_setting(doors.d->'bid'->>'maxScore',100)::numeric/g.n_top)::integer-g.bid$a$],
    array[$a$when not g.counted and g.bid>coalesce(g.top,-1) then public.luke_score_setting(doors.d->'bid'->>'maxScore',100)$a$,
          $a$when not g.counted and g.bid>coalesce(g.top,-1) then public.luke_score_setting(doors.d->'bid'->>'maxScore',100)-g.bid$a$],
    array[$a$when not g.counted and g.bid=g.top then round(public.luke_score_setting(doors.d->'bid'->>'maxScore',100)::numeric/(g.n_top+1))::integer$a$,
          $a$when not g.counted and g.bid=g.top then round(public.luke_score_setting(doors.d->'bid'->>'maxScore',100)::numeric/(g.n_top+1))::integer-g.bid$a$]];
  i integer;
begin
  for i in 1..array_length(pairs,1) loop
    if position(pairs[i][1] in def)=0 then raise exception 'luke_score_rows har endret seg (del %); oppdater migreringen.', i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;
end $$;
revoke all on function public.luke_score_rows(text,integer) from public,anon,authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
