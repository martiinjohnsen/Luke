-- Tårn: det ferdige tårnet lagres sammen med resultatet, så eieren (og deltakeren på andre enheter) kan se det i oversikten.
-- Lagres etter innsendingen; antall gaver i tårnet må stemme med resultatet. Hver gave: [x, z, w, d, rx, rz, whole].
begin;

create or replace function public.save_luke_tower_stack(p_calendar_id text,p_day integer,p_stack jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); total integer;
begin
  if jsonb_typeof(p_stack) is distinct from 'array' or jsonb_array_length(p_stack)>401 then raise exception 'Ugyldig tårn.'; end if;
  if exists(select 1 from jsonb_array_elements(p_stack) s where jsonb_typeof(s)<>'array' or jsonb_array_length(s) not between 4 and 7
      or exists(select 1 from jsonb_array_elements(s) n where jsonb_typeof(n)<>'number' or abs(n::text::numeric)>100)) then raise exception 'Ugyldig tårn.'; end if;
  select (e.value->>'count')::integer into total from public.luke_entries e
    where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block='tower';
  if total is null or total+1<>jsonb_array_length(p_stack) then return; end if;
  update public.luke_entries set value=value||jsonb_build_object('stack',p_stack)
    where calendar_id=p_calendar_id and user_id=uid and day=p_day and block='tower';
end $$;

revoke all on function public.save_luke_tower_stack(text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_luke_tower_stack(text,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
