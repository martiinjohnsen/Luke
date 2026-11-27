-- Account avatars and streaks in shared quiz results.
begin;
alter table public.luke_profiles add column avatar jsonb;
create or replace function public.set_luke_avatar(p_avatar jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  if p_avatar is null or jsonb_typeof(p_avatar)<>'object' or (select count(*) from jsonb_object_keys(p_avatar))<>6
    or not (p_avatar ?& array['character','sweater','color','scarf','glasses','hat'])
    or p_avatar->>'character' not in ('santa','snowman','reindeer','elf')
    or p_avatar->>'sweater' not in ('knit','stripes','stars','cardigan','hearts','snowflakes')
    or p_avatar->>'color' not in ('berry','forest','plum','navy','cocoa','gold')
    or p_avatar->>'scarf' not in ('none','berry','forest','plum','gold','ice')
    or p_avatar->>'glasses' not in ('none','round','square','star')
    or p_avatar->>'hat' not in ('none','santa','beanie','earmuffs','crown') then
    raise exception 'Ugyldig avatar.';
  end if;
  insert into public.luke_profiles(user_id,avatar) values(uid,p_avatar)
    on conflict(user_id) do update set avatar=excluded.avatar;
end $$;
revoke all on function public.set_luke_avatar(jsonb) from public,anon,authenticated;
grant execute on function public.set_luke_avatar(jsonb) to authenticated;

create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; m record;
  people jsonb:='[]'; days jsonb; total integer; answered integer; correct integer; unlocked integer; points numeric;
  lim integer; own boolean; opened jsonb; answers jsonb; streak integer; best_streak integer; item record;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  lim:=public.luke_available_day((c.document->>'year')::integer);
  for m in select membership.user_id,membership.joined_at,u.email,
    exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=membership.user_id) as collaborator,
    p.avatar as avatar, left(coalesce(nullif(trim(p.name),''),nullif(trim(u.raw_user_meta_data->>'name'),''),'Mottaker'),60) as name
    from public.luke_members membership join auth.users u on u.id=membership.user_id
    left join public.luke_profiles p on p.user_id=membership.user_id
    where membership.calendar_id=p_calendar_id
    order by membership.joined_at,membership.user_id loop
    with questions as materialized (
      select (d->>'day')::integer as day,public.luke_question_key((d->>'day')::integer,n::integer-1,q) as key
      from jsonb_array_elements(c.document->'doors') d
      cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n)
    ), per_day as (
      select q.day,count(*)::integer as total,count(a.question_key)::integer as answered,
        count(*) filter(where coalesce((a.result->>'correct')::boolean,false))::integer as correct,
        coalesce(sum(coalesce((a.result->>'score')::numeric,case when coalesce((a.result->>'correct')::boolean,false) then 1 else 0 end)),0) as points
      from questions q left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id
        and a.question_key=q.key and q.day<=lim group by q.day
    ) select coalesce(sum(p.total),0),coalesce(sum(p.answered),0),coalesce(sum(p.correct),0),coalesce(sum(p.points),0),
      coalesce(sum(p.total) filter(where p.day<=lim),0),
      case when own then coalesce(jsonb_agg(jsonb_build_object('day',p.day,'total',p.total,'answered',p.answered,'correct',p.correct,'points',p.points,'locked',p.day>lim) order by p.day),'[]') else '[]'::jsonb end
      into total,answered,correct,points,unlocked,days from per_day p;
    select coalesce(to_jsonb(p.opened),'[]') into opened from public.luke_progress p where p.calendar_id=p_calendar_id and p.user_id=m.user_id;
    opened:=coalesce(opened,'[]');
    if c.owner_id=uid then
      select coalesce(jsonb_object_agg(a.question_key,a.response||jsonb_build_object('result',a.result)),'{}') into answers
        from public.luke_answers a where a.calendar_id=p_calendar_id and a.user_id=m.user_id;
    end if;
    streak:=0;best_streak:=0;
    for item in select a.question_key is not null as answered,coalesce((a.result->>'correct')::boolean,false) as correct
      from jsonb_array_elements(c.document->'doors') d
      cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n)
      left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id
        and a.question_key=public.luke_question_key((d->>'day')::integer,n::integer-1,q)
      where (d->>'day')::integer<=lim order by (d->>'day')::integer,n loop
      if not item.answered then continue;
      elsif item.correct then streak:=streak+1;best_streak:=greatest(best_streak,streak);
      else streak:=0; end if;
    end loop;
    people:=people||jsonb_build_array(jsonb_build_object(
      'id',case when own then m.user_id::text else md5(p_calendar_id||':'||m.user_id::text) end,
      'name',m.name,'avatar',m.avatar,'streak',streak,'bestStreak',best_streak,'self',m.user_id=uid,'joinedAt',m.joined_at,'openedCount',jsonb_array_length(opened),
      'opened',case when own then opened else '[]'::jsonb end,
      'summary',jsonb_build_object('total',total,'answered',answered,'correct',correct,'points',points,'unlocked',unlocked,'days',days)) ||
      case when own then jsonb_build_object('email',m.email,'role',case when m.collaborator then 'collaborator' else 'recipient' end) else '{}'::jsonb end ||
      case when c.owner_id=uid then jsonb_build_object('answers',answers) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('owner',own,'available',lim,'participants',people);
end $$;

revoke all on function public.get_luke_participants(text) from public,anon,authenticated;
grant execute on function public.get_luke_participants(text) to authenticated;
commit;
