-- Eieren: se gruppen til én deltaker i «Kjøp potten» og «Midten» (alle budene/tallene, og poengene når runden er avgjort).
begin;
create or replace function public.get_luke_group_for(p_calendar_id text,p_day integer,p_block text,p_user uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c jsonb; d jsonb; g integer; ended boolean;
begin
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_block not in ('bid','middle') then raise exception 'Ukjent konkurranse.'; end if;
  select document into c from public.luke_calendars where id=p_calendar_id;
  d:=public.luke_door_at(c,p_day);
  if jsonb_typeof(d->p_block) is distinct from 'object' then raise exception 'Fant ikke konkurransen.'; end if;
  if p_block='bid' then
    select x.grp,x.ended into g,ended from public.luke_bid_groups(p_calendar_id,p_day) x where x.user_id=p_user;
  else
    select x.grp,x.ended into g,ended from public.luke_middle_groups(p_calendar_id,p_day) x where x.user_id=p_user;
  end if;
  if g is null then return jsonb_build_object('ended',false,'members','[]'::jsonb); end if;
  return jsonb_build_object('ended',ended,'all',(d->p_block->>'groupSize') is null,
    'members',coalesce((select jsonb_agg(public.luke_member_card(m.user_id)||jsonb_build_object('id',m.user_id,'self',m.user_id=p_user,
        'value',m.value,'points',case when ended and m.value is not null then coalesce(s.points,0) end) order by m.value desc nulls last)
      from (select x.user_id,x.bid value from public.luke_bid_groups(p_calendar_id,p_day) x where p_block='bid' and x.grp=g and (x.counted or x.user_id=p_user)
            union all
            select x.user_id,x.pick from public.luke_middle_groups(p_calendar_id,p_day) x where p_block='middle' and x.grp=g and (x.counted or x.user_id=p_user)) m
      left join public.luke_scores(p_calendar_id,p_day) s on s.user_id=m.user_id and s.block=p_block),'[]'::jsonb));
end $$;
revoke all on function public.get_luke_group_for(text,integer,text,uuid) from public,anon;
grant execute on function public.get_luke_group_for(text,integer,text,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
