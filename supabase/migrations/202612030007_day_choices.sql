-- «Gårsdagens resultater»: hva alle valgte i konkurransene som venter på alle (velg et tall, poengsamling,
-- enten eller, del eller stjel, stein, saks, papir), med poengene. Bare for dager som er over (eieren: alle åpne dager).
begin;
create or replace function public.luke_choice_person(p_calendar_id text,p_user uuid,p_viewer uuid,p_own boolean) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',case when p_own then p_user::text else md5(p_calendar_id||':'||p_user::text) end,'self',p_user=p_viewer)||public.luke_member_card(p_user)
$$;
create or replace function public.get_luke_day_choices(p_calendar_id text,p_day integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; own boolean; lim integer; out jsonb;
begin
  own:=public.luke_can_edit(p_calendar_id);
  select document into c from public.luke_calendars where id=p_calendar_id
    and (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid));
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  lim:=public.luke_available_day((c->>'year')::integer);
  if p_day is null or p_day<1 or p_day>lim or (not own and p_day>=lim
    and now()<make_timestamptz((c->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day') then return '[]'::jsonb; end if;
  with people as (
    select m.user_id from public.luke_members m where m.calendar_id=p_calendar_id
      and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
  ), sc as (select s.user_id,s.block,s.points from public.luke_scores(p_calendar_id,p_day) s
  ), rows as (
    select e.block,public.luke_choice_person(p_calendar_id,e.user_id,uid,own) person,e.value,null::jsonb partner,null::text partner_choice,
      (select s.points from sc s where s.user_id=e.user_id and s.block=e.block) points
    from public.luke_entries e join people p on p.user_id=e.user_id
    where e.calendar_id=p_calendar_id and e.day=p_day and e.block in ('number','collect','either')
    union all
    select 'steal',public.luke_choice_person(p_calendar_id,s.user_id,uid,own),jsonb_build_object('choice',s.choice),
      case when s.final_partner is not null then public.luke_choice_person(p_calendar_id,s.final_partner,uid,own) end,s.other,
      (select x.points from sc x where x.user_id=s.user_id and x.block='steal')
    from public.luke_steal_pairs(p_calendar_id,p_day) s where s.choice is not null
    union all
    select 'rps',public.luke_choice_person(p_calendar_id,s.user_id,uid,own),jsonb_build_object('choice',s.choice),
      case when s.final_partner is not null then public.luke_choice_person(p_calendar_id,s.final_partner,uid,own) end,s.other,
      (select x.points from sc x where x.user_id=s.user_id and x.block='rps')
    from public.luke_duel_pairs(p_calendar_id,p_day,'rps') s where s.choice is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object('block',r.block,'person',r.person,'value',r.value,'partner',r.partner,'partnerChoice',r.partner_choice,'points',coalesce(r.points,0))),'[]')
    into out from rows r;
  return out;
end $$;
revoke all on function public.luke_choice_person(text,uuid,uuid,boolean),public.get_luke_day_choices(text,integer) from public,anon,authenticated;
grant execute on function public.get_luke_day_choices(text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
