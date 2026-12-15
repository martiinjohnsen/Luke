-- «Svar dag for dag»: eieren ser hvem hver deltaker er mot i alle motspill (Del eller stjel, Stein, saks, papir,
-- Snøballkrig, Kortduell, Nissens lager, Sledelasten), også de som ikke har valgt ennå.
begin;
create or replace function public.get_luke_owner_pairs(p_calendar_id text,p_day integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c jsonb; d jsonb; b text; out jsonb:='{}';
begin
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan se dette.' using errcode='42501'; end if;
  select document into c from public.luke_calendars where id=p_calendar_id;
  if c is null or p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then return out; end if;
  d:=public.luke_door_at(c,p_day);
  if jsonb_typeof(d->'steal')='object' then
    out:=out||jsonb_build_object('steal',(select coalesce(jsonb_object_agg(s.user_id,public.luke_member_card(
      case when s.ended or s.final_partner is not distinct from s.partner then s.final_partner else s.partner end)->>'name'),'{}')
      from public.luke_steal_pairs(p_calendar_id,p_day) s));
  end if;
  foreach b in array array['rps','snowball','duel','store','load'] loop
    if jsonb_typeof(d->b)='object' then
      out:=out||jsonb_build_object(b,(select coalesce(jsonb_object_agg(s.user_id,public.luke_member_card(
        case when s.ended or s.final_partner is not distinct from s.partner then s.final_partner else s.partner end)->>'name'),'{}')
        from public.luke_duel_pairs(p_calendar_id,p_day,b) s));
    end if;
  end loop;
  return out;
end $$;
revoke all on function public.get_luke_owner_pairs(text,integer) from public,anon,authenticated;
grant execute on function public.get_luke_owner_pairs(text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
