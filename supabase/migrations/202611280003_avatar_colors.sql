-- Accept seven more avatar colors (wine, peach, sage, pine, teal, sky, lavender).
-- Existing avatar profiles stay valid; nothing is converted.
begin;
create or replace function public.set_luke_avatar(p_avatar jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  if p_avatar is null or jsonb_typeof(p_avatar)<>'object'
    or (select count(*) from jsonb_object_keys(p_avatar)) not in (6,7)
    or not (p_avatar ?& array['character','sweater','color','scarf','glasses','hat'])
    or ((select count(*) from jsonb_object_keys(p_avatar))=7 and not (p_avatar ? 'hatColor'))
    or p_avatar->>'character' not in ('santa','mrs_claus','snowman','reindeer','elf','elf_woman','gingerbread','polar_bear','penguin','fox','angel','santa_kid','angel_girl','santa_girl')
    or p_avatar->>'sweater' not in ('knit','stripes','stars','cardigan','hearts','snowflakes')
    or p_avatar->>'color' not in ('berry','forest','plum','navy','cocoa','gold','black','ice','rose','champagne','terracotta','silver','wine','peach','sage','pine','teal','sky','lavender')
    or p_avatar->>'scarf' not in ('none','berry','forest','plum','gold','ice','classic','thick','thin','bow','tie','kerchief','collar','bell','lights','medal')
    or p_avatar->>'glasses' not in ('none','round','square','star')
    or p_avatar->>'hat' not in ('none','santa','beanie','earmuffs','crown','tophat','beret','hood','party','wintercap','starband','treehat','halo')
    or (p_avatar ? 'hatColor' and (jsonb_typeof(p_avatar->'hatColor')<>'string'
      or p_avatar->>'hatColor' not in ('berry','forest','plum','navy','cocoa','gold','black','ice','rose','champagne','terracotta','silver','wine','peach','sage','pine','teal','sky','lavender'))) then
    raise exception 'Ugyldig avatar.';
  end if;
  insert into public.luke_profiles(user_id,avatar) values(uid,p_avatar)
    on conflict(user_id) do update set avatar=excluded.avatar;
end $$;
revoke all on function public.set_luke_avatar(jsonb) from public,anon,authenticated;
grant execute on function public.set_luke_avatar(jsonb) to authenticated;
commit;
