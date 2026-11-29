-- Reaksjon på pallen: bare ett ord (eller en emoji), høyst 16 tegn. Tom tekst gir standardordet tilbake.
-- Eksisterende reaksjoner med flere ord kortes ned til det første ordet.
begin;
create or replace function public.set_luke_reaction(p_calendar_id text, p_text text, p_style text default 'speech') returns void
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
  clean text:=left(split_part(regexp_replace(trim(coalesce(p_text,'')),'\s+',' ','g'),' ',1),16);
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
update public.luke_reactions set text=left(split_part(regexp_replace(trim(text),'\s+',' ','g'),' ',1),16)
  where text ~ '\s' or char_length(text)>16;
revoke all on function public.set_luke_reaction(text,text,text) from public, anon;
grant execute on function public.set_luke_reaction(text,text,text) to authenticated;
commit;
