-- Belastning (1. desember 2026): sanntid (postgres_changes) sjekket hver endring mot hver tilkoblede telefon og tok mest kapasitet
-- på den lille databasen. Appen spør uansett tjeneren jevnlig, så tabellene tas ut av sanntidspublikasjonen.
-- Kan legges tilbake med «alter publication supabase_realtime add table …» ved større database.
begin;
alter publication supabase_realtime drop table public.luke_profiles, public.luke_members, public.luke_updates, public.luke_answers,
  public.luke_progress, public.luke_preview_progress, public.luke_glass_settings, public.luke_greetings;
commit;
