-- Reaksjon på pallen: ett ord på høyst 10 tegn, eller én emoji (høyst 16 tegn i lagring).
-- Eksisterende ord over 10 tegn kortes ned.
begin;
create or replace function public.set_luke_reaction(p_calendar_id text, p_text text, p_style text default 'speech') returns void
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
  word text:=split_part(regexp_replace(trim(coalesce(p_text,'')),'\s+',' ','g'),' ',1);
  clean text;
begin
  if not exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  -- Emoji (tegn over U+2000 uten bokstaver/tall) får litt mer plass fordi én emoji kan bestå av flere tegn.
  clean:=case when word ~ '[ -\U0010FFFF]' and word !~ '[0-9A-Za-zÀ-ÿ]' then left(word,16) else left(word,10) end;
  if clean='' then
    delete from public.luke_reactions where calendar_id=p_calendar_id and user_id=uid;
    return;
  end if;
  insert into public.luke_reactions(calendar_id,user_id,text,style,updated_at)
    values(p_calendar_id,uid,clean,case when p_style in ('speech','thought','shout') then p_style else 'speech' end,now())
    on conflict (calendar_id,user_id) do update set text=excluded.text,style=excluded.style,updated_at=now();
end $$;
update public.luke_reactions set text=left(text,10)
  where char_length(text)>10 and not (text ~ '[ -\U0010FFFF]' and text !~ '[0-9A-Za-zÀ-ÿ]');
revoke all on function public.set_luke_reaction(text,text,text) from public, anon;
grant execute on function public.set_luke_reaction(text,text,text) to authenticated;
commit;
