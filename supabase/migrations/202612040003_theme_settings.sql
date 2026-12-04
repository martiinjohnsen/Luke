-- Utseende (lys, mørk eller automatisk) lagres på kontoen, så valget følger brukeren mellom enheter.
-- Uten lagret valg er det «automatisk» (følger enhetens lys/mørk-innstilling).
begin;
create table if not exists public.luke_theme_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null check(theme in ('light','dark','auto')),
  updated_at timestamptz not null default now()
);
alter table public.luke_theme_settings enable row level security;
revoke all on public.luke_theme_settings from anon,authenticated;
grant select on public.luke_theme_settings to authenticated;
do $$ begin
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='luke_theme_settings' and policyname='own_theme') then
    create policy own_theme on public.luke_theme_settings for select to authenticated using(user_id=(select auth.uid()));
  end if;
end $$;
create or replace function public.luke_theme(p_theme text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid := public.luke_require_user(); result text;
begin
  if p_theme is not null then
    if p_theme not in ('light','dark','auto') then raise exception 'Velg lys, mørk eller automatisk.'; end if;
    insert into public.luke_theme_settings(user_id,theme) values(uid,p_theme)
      on conflict(user_id) do update set theme=excluded.theme,updated_at=now()
      where public.luke_theme_settings.theme is distinct from excluded.theme;
  end if;
  select theme into result from public.luke_theme_settings where user_id=uid;
  return jsonb_build_object('theme',coalesce(result,'auto'));
end $$;
revoke all on function public.luke_theme(text) from public,anon,authenticated;
grant execute on function public.luke_theme(text) to authenticated;
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='luke_theme_settings') then
    alter publication supabase_realtime add table public.luke_theme_settings;
  end if;
end $$;
notify pgrst,'reload schema';
commit;
