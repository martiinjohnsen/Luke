-- Ytelse (1. desember 2026, mange deltakere samtidig):
--  * get_luke_participants regner ut spørsmålsnøklene én gang, ikke to ganger per deltaker.
--  * luke_entry_state regner ut dagens poeng én gang (før to ganger).
begin;

create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; m record;
  people jsonb:='[]'; days jsonb; total integer; answered integer; correct integer; unlocked integer; points numeric;
  lim integer; own boolean; opened jsonb; answers jsonb; streak integer; best_streak integer; item record;
  opened_at jsonb; open_delay numeric; today_has boolean:=false; today_done boolean;
  entries jsonb; all_scores jsonb; scores jsonb; qkeys jsonb;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  lim:=public.luke_available_day((c.document->>'year')::integer);
  select coalesce(jsonb_agg(to_jsonb(s)),'[]') into all_scores from public.luke_scores(p_calendar_id) s;
  -- Spørsmålsnøklene (dag, rekkefølge, nøkkel) regnes ut én gang for alle deltakerne.
  select coalesce(jsonb_agg(jsonb_build_object('day',(d->>'day')::integer,'n',n,'key',public.luke_question_key((d->>'day')::integer,n::integer-1,q)) order by (d->>'day')::integer,n),'[]')
    into qkeys from jsonb_array_elements(c.document->'doors') d
    cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n);
  for m in select membership.user_id,membership.joined_at,u.email,
    exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=membership.user_id) as collaborator,
    p.avatar as avatar, left(coalesce(nullif(trim(p.name),''),nullif(trim(u.raw_user_meta_data->>'name'),''),'Mottaker'),60) as name
    from public.luke_members membership join auth.users u on u.id=membership.user_id
    left join public.luke_profiles p on p.user_id=membership.user_id
    where membership.calendar_id=p_calendar_id
    order by membership.joined_at,membership.user_id loop
    select coalesce(jsonb_agg(jsonb_build_object('day',x.day,'block',x.block,'points',x.points,'done',x.done,'failed',x.failed,'seconds',x.seconds,'provisional',x.provisional) order by x.day,x.block),'[]')
      into scores from jsonb_to_recordset(all_scores) x(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean)
      where x.user_id=m.user_id;
    with questions as materialized (
      select (x->>'day')::integer as day,x->>'key' as key from jsonb_array_elements(qkeys) x
    ), per_day as (
      select q.day,count(*)::integer as total,count(a.question_key)::integer as answered,
        count(*) filter(where coalesce((a.result->>'correct')::boolean,false))::integer as correct
      from questions q left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id
        and a.question_key=q.key and q.day<=lim group by q.day
    ), day_points as (
      select (x->>'day')::integer as day,sum((x->>'points')::numeric) as points from jsonb_array_elements(scores) x group by 1
    ) select coalesce(sum(p.total),0),coalesce(sum(p.answered),0),coalesce(sum(p.correct),0),
      coalesce(sum(p.total) filter(where p.day<=lim),0),
      case when own then coalesce(jsonb_agg(jsonb_build_object('day',p.day,'total',p.total,'answered',p.answered,'correct',p.correct,
        'points',coalesce((select dp.points from day_points dp where dp.day=p.day),0),'locked',p.day>lim) order by p.day),'[]') else '[]'::jsonb end
      into total,answered,correct,unlocked,days from per_day p;
    select coalesce(sum((x->>'points')::numeric),0) into points from jsonb_array_elements(scores) x;
    select coalesce(to_jsonb(p.opened),'[]'),coalesce(p.opened_at,'{}') into opened,opened_at from public.luke_progress p where p.calendar_id=p_calendar_id and p.user_id=m.user_id;
    opened:=coalesce(opened,'[]'); opened_at:=coalesce(opened_at,'{}');
    select coalesce(jsonb_agg(jsonb_build_object('day',e.day,'block',e.block,
        'points',coalesce((select (x->>'points')::numeric from jsonb_array_elements(scores) x where (x->>'day')::integer=e.day and x->>'block'=e.block),0),
        'seconds',e.seconds,'rank',e.rank)||case when own or m.user_id=uid then jsonb_build_object('value',e.value) else '{}'::jsonb end order by e.day,e.block),'[]')
      into entries from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=m.user_id and e.day<=lim;
    -- Dagens konkurranse: er alt i dagens luke gjennomført (eller tiden ute)?
    select coalesce(bool_and((x->>'done')::boolean),false) into today_done
      from jsonb_array_elements(scores) x where (x->>'day')::integer=lim and x->>'block'<>'teams';
    today_has:=today_has or exists(select 1 from jsonb_array_elements(scores) x where (x->>'day')::integer=lim and x->>'block'<>'teams');
    -- Morgenfugl: snitt minutter fra luka ble tilgjengelig (00:00 norsk tid) til første åpning.
    select round(avg(extract(epoch from (v::timestamptz - make_timestamptz((c.document->>'year')::integer,12,k::integer,0,0,0,'Europe/Oslo')))/60)::numeric,1)
      into open_delay from jsonb_each_text(opened_at) e(k,v) where k ~ '^([1-9]|1[0-9]|2[0-4])$';
    if c.owner_id=uid then
      select coalesce(jsonb_object_agg(a.question_key,a.response||jsonb_build_object('result',a.result)),'{}') into answers
        from public.luke_answers a where a.calendar_id=p_calendar_id and a.user_id=m.user_id;
    end if;
    streak:=0;best_streak:=0;
    for item in select a.question_key is not null as answered,coalesce((a.result->>'correct')::boolean,false) as correct
      from jsonb_array_elements(qkeys) with ordinality k(x,o)
      left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id and a.question_key=k.x->>'key'
      where (k.x->>'day')::integer<=lim order by k.o loop
      if not item.answered then continue;
      elsif item.correct then streak:=streak+1;best_streak:=greatest(best_streak,streak);
      else streak:=0; end if;
    end loop;
    people:=people||jsonb_build_array(jsonb_build_object(
      'id',case when own then m.user_id::text else md5(p_calendar_id||':'||m.user_id::text) end,
      'name',m.name,'avatar',m.avatar,'streak',streak,'bestStreak',best_streak,'openDelay',open_delay,'todayDone',coalesce(today_done,false),
      'entries',entries,'scores',scores,'self',m.user_id=uid,'joinedAt',m.joined_at,'openedCount',jsonb_array_length(opened),
      'opened',case when own then opened else '[]'::jsonb end,
      'summary',jsonb_build_object('total',total,'answered',answered,'correct',correct,'points',points,'unlocked',unlocked,'days',days)) ||
      case when own then jsonb_build_object('email',m.email,'role',case when m.collaborator then 'collaborator' else 'recipient' end) else '{}'::jsonb end ||
      case when c.owner_id=uid then jsonb_build_object('answers',answers) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('owner',own,'available',lim,'todayCompetition',today_has,'participants',people);
end $$;

create or replace function public.luke_entry_state(p_calendar_id text,p_day integer,p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  -- Poengene for dagen regnes ut én gang.
  with day_scores as materialized (select * from public.luke_scores(p_calendar_id,p_day)),
  mine as materialized (select * from day_scores s where s.user_id=p_user)
  select jsonb_build_object(
    'entries',coalesce((select jsonb_object_agg(e.block,jsonb_build_object('value',e.value,'seconds',e.seconds,'rank',e.rank,
      'points',coalesce((select m.points from mine m where m.block=e.block),0)))
      from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day),'{}'),
    -- «Velg et tall» og «Poengsamling»: fordelingen vises når alle har valgt eller dagen er over.
    'numbers',case when exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='number')
      and not exists(select 1 from mine m where m.block='number' and m.provisional)
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'number' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='number' group by 1) t) else null end,
    'boxes',case when exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='collect')
      and not exists(select 1 from mine m where m.block='collect' and m.provisional)
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'box' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='collect' group by 1) t) else null end,
    -- Enten eller: fordelingen vises når alle har valgt eller dagen er over (og bare for dem som har valgt).
    'either',case when (now()>=make_timestamptz((c.document->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
        or not exists(select 1 from day_scores s where s.block='either' and s.provisional))
      and exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='either')
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'choice' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='either'
          and not exists(select 1 from public.luke_collaborators x where x.calendar_id=p_calendar_id and x.user_id=e.user_id) group by 1) t) else null end,
    'started',coalesce((select jsonb_object_agg(substr(s.grp,6),s.started_at) from public.luke_timed_starts s
      where s.calendar_id=p_calendar_id and s.user_id=p_user and s.day=p_day and s.grp like 'game:%'),'{}'),
    'scores',coalesce((select jsonb_object_agg(m.block,jsonb_build_object('points',m.points,'done',m.done,'failed',m.failed,'seconds',m.seconds,'provisional',m.provisional)) from mine m),'{}'),
    'now',clock_timestamp())
  from public.luke_calendars c where c.id=p_calendar_id
$$;

revoke all on function public.luke_entry_state(text,integer,uuid) from public,anon,authenticated;
grant execute on function public.get_luke_participants(text) to authenticated;
notify pgrst,'reload schema';
commit;
