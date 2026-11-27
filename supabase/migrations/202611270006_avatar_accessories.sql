-- Extend avatar colors, headwear and neckwear while preserving older profiles.
begin;
create or replace function public.set_luke_avatar(p_avatar jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  if p_avatar is null or jsonb_typeof(p_avatar)<>'object' or (select count(*) from jsonb_object_keys(p_avatar))<>6
    or not (p_avatar ?& array['character','sweater','color','scarf','glasses','hat'])
    or p_avatar->>'character' not in ('santa','snowman','reindeer','elf','gingerbread','polar_bear','penguin')
    or p_avatar->>'sweater' not in ('knit','stripes','stars','cardigan','hearts','snowflakes')
    or p_avatar->>'color' not in ('berry','forest','plum','navy','cocoa','gold','black','ice','rose','champagne','terracotta','silver')
    or p_avatar->>'scarf' not in ('none','berry','forest','plum','gold','ice','classic','thick','thin','bow','tie','kerchief','collar')
    or p_avatar->>'glasses' not in ('none','round','square','star')
    or p_avatar->>'hat' not in ('none','santa','beanie','earmuffs','crown','tophat','beret','hood','party','wintercap') then
    raise exception 'Ugyldig avatar.';
  end if;
  insert into public.luke_profiles(user_id,avatar) values(uid,p_avatar)
    on conflict(user_id) do update set avatar=excluded.avatar;
end $$;
revoke all on function public.set_luke_avatar(jsonb) from public,anon,authenticated;
grant execute on function public.set_luke_avatar(jsonb) to authenticated;
commit;
