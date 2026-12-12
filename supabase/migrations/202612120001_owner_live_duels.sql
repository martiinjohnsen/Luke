-- «Svar dag for dag»: eieren ser motstanderen, trekket og resultatet i Snøballkrig, Kortduell, Nissens lager og
-- Sledelasten (som i Stein, saks, papir) mens dagen pågår.
begin;
create or replace function public.get_luke_owner_live(p_calendar_id text,p_day integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c jsonb; d jsonb; b text; out jsonb:='[]'; mx integer; na integer; nb integer; last jsonb;
begin
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan se dette.' using errcode='42501'; end if;
  select document into c from public.luke_calendars where id=p_calendar_id;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then return jsonb_build_object('live',out,'last','{}'::jsonb); end if;
  d:=public.luke_door_at(c,p_day);
  if jsonb_typeof(d->'steal')='object' then
    mx:=public.luke_score_setting(d->'steal'->>'maxScore',100);
    select out||coalesce(jsonb_agg(jsonb_build_object('user',s.user_id,'block','steal','choice',s.choice,
        'partner',public.luke_member_card(case when s.ended or s.final_partner is not distinct from s.partner then s.final_partner else s.partner end)->>'name',
        'waiting',not (s.ended or (s.partner is not null and s.final_partner=s.partner and s.other is not null)),
        'partnerChoice',case when s.ended or (s.partner is not null and s.final_partner=s.partner) then s.other end,
        'points',case when not (s.ended or (s.partner is not null and s.final_partner=s.partner and s.other is not null)) then null when s.choice='share' and coalesce(s.other,'share') in ('share','guess') then round(mx/2.0)::integer
          when s.choice='steal' and coalesce(s.other,'share')='share' then mx
          when s.choice='guess' and s.other='steal' then round(mx/3.0)::integer else 0 end)),'[]')
      into out from public.luke_steal_pairs(p_calendar_id,p_day) s where s.choice is not null;
  end if;
  if jsonb_typeof(d->'rps')='object' then
    mx:=public.luke_score_setting(d->'rps'->>'maxScore',100);
    select out||coalesce(jsonb_agg(jsonb_build_object('user',s.user_id,'block','rps','choice',s.choice,
        'partner',public.luke_member_card(case when s.ended or s.final_partner is not distinct from s.partner then s.final_partner else s.partner end)->>'name',
        'waiting',not (s.ended or (s.partner is not null and s.final_partner=s.partner and s.other is not null)),
        'partnerChoice',case when s.ended or (s.partner is not null and s.final_partner=s.partner) then s.other end,
        'points',case when not (s.ended or (s.partner is not null and s.final_partner=s.partner and s.other is not null)) then null when s.other is null or s.other=s.choice then round(mx/2.0)::integer
          when (s.choice='rock' and s.other='scissors') or (s.choice='scissors' and s.other='paper') or (s.choice='paper' and s.other='rock') then mx else 0 end)),'[]')
      into out from public.luke_duel_pairs(p_calendar_id,p_day,'rps') s where s.choice is not null;
  end if;
  foreach b in array array['snowball','duel','store','load'] loop
    if jsonb_typeof(d->b)='object' then
      mx:=public.luke_score_setting(d->b->>'maxScore',100);
      select out||coalesce(jsonb_agg(jsonb_build_object('user',s.user_id,'block',b,'choice',s.choice,
          'partner',public.luke_member_card(case when s.ended or s.final_partner is not distinct from s.partner then s.final_partner else s.partner end)->>'name',
          'waiting',not (s.ended or (s.partner is not null and s.final_partner=s.partner and s.other is not null)),
          'partnerChoice',case when s.ended or (s.partner is not null and s.final_partner=s.partner) then s.other end,
          'points',case when not (s.ended or (s.partner is not null and s.final_partner=s.partner and s.other is not null)) then null
            else public.luke_duel_points(b,mx,s.choice,s.other) end)),'[]')
        into out from public.luke_duel_pairs(p_calendar_id,p_day,b) s where s.choice is not null;
    end if;
  end loop;
  if jsonb_typeof(d->'either')='object' then
    mx:=public.luke_score_setting(d->'either'->>'maxScore',100);
    select count(*) filter(where e.value->>'choice'='a'),count(*) filter(where e.value->>'choice'='b') into na,nb
      from public.luke_entries e join public.luke_members m on m.calendar_id=e.calendar_id and m.user_id=e.user_id
      where e.calendar_id=p_calendar_id and e.day=p_day and e.block='either';
    select out||coalesce(jsonb_agg(jsonb_build_object('user',e.user_id,'block','either','choice',e.value->>'choice',
        'points',case when na=nb then round(mx/2.0)::integer when (e.value->>'choice'='a' and na<nb) or (e.value->>'choice'='b' and nb<na) then mx else 0 end)),'[]')
      into out from public.luke_entries e join public.luke_members m on m.calendar_id=e.calendar_id and m.user_id=e.user_id
      where e.calendar_id=p_calendar_id and e.day=p_day and e.block='either';
  end if;
  select coalesce(jsonb_object_agg(x.user_id,x.at),'{}') into last from (
    select t.user_id,max(t.at) at from (
      select a.user_id,a.created_at at from public.luke_answers a where a.calendar_id=p_calendar_id and a.question_key like p_day||'-%'
      union all select e.user_id,e.created_at from public.luke_entries e where e.calendar_id=p_calendar_id and e.day=p_day) t group by t.user_id) x;
  return jsonb_build_object('live',out,'last',last);
end $$;
revoke all on function public.get_luke_owner_live(text,integer) from public,anon,authenticated;
grant execute on function public.get_luke_owner_live(text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
