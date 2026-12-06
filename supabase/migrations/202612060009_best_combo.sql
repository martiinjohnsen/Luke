-- Beste kombo lagres sammen med resultatet i Tårn, Trykk og Rytme (6. des. 2026), så den kan vises i poengboksen.
-- Valgfritt felt «best» (0–9999, aldri over antallet). Endres i gjeldende definisjon av submit_luke_entry.
begin;
do $$
declare def text := pg_get_functiondef('public.submit_luke_entry(text,integer,text,jsonb)'::regprocedure);
  best text := $a$||case when p_value->>'best' ~ '^[0-9]{1,4}$' then jsonb_build_object('best',least((p_value->>'best')::integer,(p_value->>'count')::integer)) else '{}'::jsonb end$a$;
  old_tower text := $a$'tower',jsonb_build_object('count',(p_value->>'count')::integer)$a$;
  old_ring text := $a$then jsonb_build_object('tries',(p_value->>'tries')::integer) else '{}'::jsonb end$a$;
begin
  if position(old_tower in def)=0 or position(old_ring in def)=0 then raise exception 'submit_luke_entry har endret seg; oppdater migreringen.'; end if;
  def:=replace(def,old_tower,old_tower||best);
  def:=replace(def,old_ring,old_ring||best);
  execute def;
end $$;
revoke all on function public.submit_luke_entry(text,integer,text,jsonb) from public,anon;
grant execute on function public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
