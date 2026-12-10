-- Høyere eller lavere: likt teller nå som feil (10. des. 2026). Første runde klares fortsatt når det finnes et kort som gjør
-- gjetningen riktig (alltid, unntatt «lavere» på ess eller «høyere» på konge).
-- Nissesleden: avsenderen velger brettet (9 × 9, 13 × 13 eller 17 × 17), så høyst 17 · 17 − 1 = 288 gaver.
begin;
do $$
declare def text; pairs text[][]; i integer;
begin
  def:=pg_get_functiondef('public.play_luke_gamble(text,integer,text,text,integer)'::regprocedure);
  pairs:=array[
    array[$a$          and (g.rounds>0 or (case when slot=1 then x.card%13>=g.ball%13 else x.card%13<=g.ball%13 end))
        order by random() limit 1;$a$,
          $a$        order by case when g.rounds=0 and (case when slot=1 then x.card%13>g.ball%13 else x.card%13<g.ball%13 end) then 0 else 1 end, random() limit 1;$a$],
    array[$a$won:=case when slot=1 then card%13>=g.ball%13 else card%13<=g.ball%13 end;$a$,
          $a$won:=case when slot=1 then card%13>g.ball%13 else card%13<g.ball%13 end;$a$]];
  for i in 1..array_length(pairs,1) loop
    if (length(def)-length(replace(def,pairs[i][1],'')))/length(pairs[i][1])<>1 then raise exception 'play_luke_gamble har endret seg; oppdater migreringen (%).',i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;

  def:=pg_get_functiondef('public.submit_luke_entry(text,integer,text,jsonb)'::regprocedure);
  if (length(def)-length(replace(def,$a$(p_value->>'count')::integer>168$a$,'')))/length($a$(p_value->>'count')::integer>168$a$)<>1 then
    raise exception 'submit_luke_entry har endret seg; oppdater migreringen.'; end if;
  execute replace(def,$a$(p_value->>'count')::integer>168$a$,$a$(p_value->>'count')::integer>288$a$);
end $$;
commit;
