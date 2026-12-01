-- Rettferdig tid ved nye forsøk: appen prøver innsendingen på nytt ved nettfeil, så telefonens tid kan være opptil 60 s kortere
-- enn tjenerens måling (før 15 s).
begin;
create or replace function public.luke_fair_seconds(p_server numeric,p_client text) returns numeric
language sql immutable set search_path='' as $$
  select case when p_client ~ '^[0-9]{1,5}(\.[0-9]+)?$' and p_client::numeric<=p_server+0.5
    then round(greatest(p_client::numeric,p_server-60,0),3) else p_server end
$$;
revoke all on function public.luke_fair_seconds(numeric,text) from public,anon,authenticated;
commit;
