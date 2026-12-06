-- Slå nissen: et resultat over grensen avvises ikke lenger («Ugyldig resultat.» gjorde at hele resultatet gikk tapt, 6. des. 2026).
-- Grensen er 30 slag i sekundet (flere fingre samtidig), og et høyere tall settes ned til grensen. Det samme for Trykk og Rytme.
-- Endres i gjeldende definisjon av submit_luke_entry (bare disse to linjene).
begin;
do $$
declare def text := pg_get_functiondef('public.submit_luke_entry(text,integer,text,jsonb)'::regprocedure);
  old_cap text := 'cap:=case p_block when ''punch'' then 20*time_limit';
  old_check text := 'if coalesce(p_value->>''count'','''') !~ ''^[0-9]{1,5}$'' or (p_value->>''count'')::integer>cap then raise exception ''Ugyldig resultat.''; end if;';
begin
  if position(old_cap in def)=0 or position(old_check in def)=0 then raise exception 'submit_luke_entry har endret seg; oppdater migreringen.'; end if;
  def:=replace(def,old_cap,'cap:=case p_block when ''punch'' then 30*time_limit');
  def:=replace(def,old_check,'if coalesce(p_value->>''count'','''') !~ ''^[0-9]{1,5}$'' then raise exception ''Ugyldig resultat.''; end if;
    if (p_value->>''count'')::integer>cap then p_value:=jsonb_set(p_value,''{count}'',to_jsonb(cap)); end if;');
  execute def;
end $$;
revoke all on function public.submit_luke_entry(text,integer,text,jsonb) from public,anon;
grant execute on function public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
