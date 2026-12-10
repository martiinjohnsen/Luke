-- Terningkast: første kast klares alltid (som Prøv lykken og Høyere eller lavere). I runde 1 kastes terningen
-- blant de fem tallene man ikke valgte; senere runder er helt tilfeldige som før.
begin;
do $$
declare def text; old text:='roll:=1+floor(random()*6)::integer;';
begin
  def:=pg_get_functiondef('public.play_luke_gamble(text,integer,text,text,integer)'::regprocedure);
  if (length(def)-length(replace(def,old,'')))/length(old)<>1 then
    raise exception 'play_luke_gamble har endret seg; oppdater migreringen.';
  end if;
  execute replace(def,old,'roll:=case when g.rounds=0 then (slot+floor(random()*5)::integer)%6+1 else 1+floor(random()*6)::integer end;');
end $$;
commit;
