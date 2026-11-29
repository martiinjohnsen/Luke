-- Reaksjon på pallen: de som står på pallen i konkurranseoversikten kan legge igjen
-- et ord eller en emoji i en boble (snakke-, tenke- eller skrikeboble) over figuren sin.
-- Alle i kalenderen ser reaksjonene. Ny tabell; eksisterende data er uendret.
begin;
create table if not exists public.luke_reactions (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 24),
  style text not null default 'speech' check (style in ('speech','thought','shout')),
  updated_at timestamptz not null default now(),
  primary key (calendar_id, user_id)
);
alter table public.luke_reactions enable row level security;
revoke all on public.luke_reactions from anon, authenticated;

create or replace function public.set_luke_reaction(p_calendar_id text, p_text text, p_style text default 'speech') returns void
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); clean text:=left(trim(coalesce(p_text,'')),24);
begin
  if not exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  if clean='' then
    delete from public.luke_reactions where calendar_id=p_calendar_id and user_id=uid;
    return;
  end if;
  insert into public.luke_reactions(calendar_id,user_id,text,style,updated_at)
    values(p_calendar_id,uid,clean,case when p_style in ('speech','thought','shout') then p_style else 'speech' end,now())
    on conflict (calendar_id,user_id) do update set text=excluded.text,style=excluded.style,updated_at=now();
end $$;

-- Samme deltaker-ID som get_luke_participants (egen ID for eier/en selv, ellers en hash).
create or replace function public.get_luke_reactions(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); own boolean:=public.luke_can_edit(p_calendar_id);
begin
  if not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  return coalesce((select jsonb_object_agg(
      case when own then r.user_id::text else md5(p_calendar_id||':'||r.user_id::text) end,
      jsonb_build_object('text',r.text,'style',r.style))
    from public.luke_reactions r
    join public.luke_members m on m.calendar_id=r.calendar_id and m.user_id=r.user_id
    where r.calendar_id=p_calendar_id),'{}'::jsonb);
end $$;
revoke all on function public.set_luke_reaction(text,text,text) from public, anon;
revoke all on function public.get_luke_reactions(text) from public, anon;
grant execute on function public.set_luke_reaction(text,text,text) to authenticated;
grant execute on function public.get_luke_reactions(text) to authenticated;
commit;
