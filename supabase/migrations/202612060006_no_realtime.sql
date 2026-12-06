-- Appen bruker ikke lenger sanntidsabonnementer (6. des. 2026): lyttingen (sanntidstjenestens lesing av endringsloggen)
-- var den største belastningen på databasen, og bare utseende-innstillingen var med i sanntidsoppsettet.
-- Appen henter i stedet når den vises igjen og jevnlig.
do $$ begin
  if exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='luke_theme_settings') then
    alter publication supabase_realtime drop table public.luke_theme_settings;
  end if;
end $$;
