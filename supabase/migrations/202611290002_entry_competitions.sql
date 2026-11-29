-- Nye konkurranser som lagres som innsendinger: «Skriv et tall», «Dagens
-- utfordring», memory og puslespill (door.number/challenge/memory/puzzle).
-- Innsendinger ligger i luke_entries (én per person, luke og konkurranse).
-- Poeng: tall 3/2/1/0 etter hvor mange andre som valgte det samme, memory og
-- puslespill 3 poeng pluss fartsbonus (opptil dobbelt), utfordringen rangeres
-- av eieren (foreløpig uten poeng). Eksisterende data er uendret.
begin;

create table if not exists public.luke_entries (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day integer not null check(day between 1 and 24),
  block text not null check(block in ('number','challenge','memory','puzzle')),
  value jsonb not null default '{}',
  seconds numeric,
  rank integer check(rank between 1 and 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(calendar_id,user_id,day,block)
);
alter table public.luke_entries enable row level security;
revoke all on public.luke_entries from public,anon,authenticated;

create or replace function public.luke_guard_calendar_media() returns trigger
language plpgsql security definer set search_path='' as $$
declare attachment record; d jsonb; k text; e jsonb; allowed text[];
begin
  for d in select value from jsonb_array_elements(new.document->'doors') loop
    if d ? 'extra' then
      if jsonb_typeof(d->'extra') is distinct from 'object' then raise exception 'Ugyldige innholdsbokser.'; end if;
      for k,e in select * from jsonb_each(d->'extra') loop
        if k !~ '^(giftcard|image|audio|video|link|map|quiz|activity|scratch):[23]$' or jsonb_typeof(e) is distinct from 'object'
          or e ? 'extra' or e->>'day' is distinct from d->>'day' or e->>'kind' is distinct from 'message'
          or e->>'title' is distinct from '' or e->>'body' is distinct from ''
          or e->'contentOrder' is distinct from jsonb_build_array(split_part(k,':',1)) then raise exception 'Opptil tre bokser av hver innholdstype er tillatt.'; end if;
        allowed:=array['day','kind','title','body','contentOrder']||case split_part(k,':',1)
          when 'giftcard' then array['giftCard'] when 'image' then array['image','imageAlt'] when 'audio' then array['audio']
          when 'video' then array['videoUrl'] when 'link' then array['link'] when 'quiz' then array['questions'] when 'activity' then array['activity'] when 'scratch' then array['scratch'] when 'map' then array['map'] end;
        if exists(select 1 from jsonb_object_keys(e) field where not field=any(allowed)) then raise exception 'Ugyldig innholdsboks.'; end if;
        if e ? 'questions' and (jsonb_typeof(e->'questions') is distinct from 'array' or jsonb_array_length(e->'questions')>32) then raise exception 'For mange spørsmål i quizboksen.'; end if;
      end loop;
    end if;
    if d ? 'contentOrder' then
      if jsonb_typeof(d->'contentOrder') is distinct from 'array' or jsonb_array_length(d->'contentOrder')>22
        or exists(select 1 from jsonb_array_elements_text(d->'contentOrder') id where id !~ '^(giftcard|image|audio|video|link|map|quiz|activity|scratch)(:[23])?$|^(number|challenge|memory|puzzle|effect)$'
          or (strpos(id,':')>0 and not coalesce(d->'extra','{}') ? id))
        or (select count(distinct id) from jsonb_array_elements_text(d->'contentOrder') id)<>jsonb_array_length(d->'contentOrder') then raise exception 'Ugyldig rekkefølge på innholdsbokser.'; end if;
    end if;
  end loop;
  perform 1 from public.luke_media where path in (select substring(source from 12) from public.luke_door_media(new.document)) order by path for share;
  for attachment in select * from public.luke_door_media(new.document) loop
    if not exists(select 1 from public.luke_media where path=substring(attachment.source from 12) and calendar_id=new.id
      and day=attachment.day and scope='door' and user_id=new.owner_id and uploaded_at is not null and not deleting) then
      raise exception 'Vedlegget er ikke tilgjengelig for denne luka. Legg det til på nytt.'; end if;
  end loop;
  return new;
end $$;

create or replace function public.luke_door_media(c jsonb) returns table(source text,day integer)
language sql immutable set search_path='' as $$
  select v.source,(d->>'day')::integer from jsonb_array_elements(c->'doors') d
  cross join lateral (select d as payload union all select value from jsonb_each(coalesce(d->'extra','{}'))) p
  cross join lateral (
    select p.payload->>'image' source union all
    select p.payload->>'audio' union all
    select p.payload->'scratch'->>'image' union all
    select q->>'explanationImage' from jsonb_array_elements(coalesce(p.payload->'questions','[]')) q union all
    select q->>'explanationAudio' from jsonb_array_elements(coalesce(p.payload->'questions','[]')) q union all
    select card from jsonb_array_elements_text(case when jsonb_typeof(p.payload->'memory'->'cards')='array' then p.payload->'memory'->'cards' else '[]'::jsonb end) card union all
    select p.payload->'puzzle'->>'image'
  ) v where v.source like 'luke-media:%'
$$;

create or replace function public.luke_media_can_read(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.luke_media a join public.luke_calendars c on c.id=a.calendar_id
    where a.path=p_path and not a.deleting and ((public.luke_can_edit(c.id) and (a.scope='door' or exists(
      select 1 from public.luke_greetings g where g.calendar_id=c.id and g.user_id=a.user_id and g.day=a.day
        and (g.image='luke-media:'||a.path or g.audio='luke-media:'||a.path)) or exists(
      select 1 from public.luke_entries e where e.calendar_id=c.id and e.user_id=a.user_id and e.day=a.day
        and (e.value->>'image'='luke-media:'||a.path or e.value->>'audio'='luke-media:'||a.path)))) or
      (exists(select 1 from public.luke_members m where m.calendar_id=c.id and m.user_id=auth.uid()) and
       ((a.scope='door' and a.uploaded_at is not null and a.day<=public.luke_available_day((c.document->>'year')::integer) and exists(
         select 1 from public.luke_door_media(c.document) v where v.day=a.day and v.source='luke-media:'||a.path)) or
        (a.scope='reply' and a.user_id=auth.uid())))))
$$;

create or replace function public.luke_media_can_remove(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.luke_media a where a.path=p_path and a.user_id=auth.uid() and a.created_at<now()-interval '1 day'
    and not exists(select 1 from public.luke_calendars c where c.id=a.calendar_id and strpos(c.document::text,'luke-media:'||a.path)>0)
    and not exists(select 1 from public.luke_greetings g where g.image='luke-media:'||a.path or g.audio='luke-media:'||a.path)
    and not exists(select 1 from public.luke_entries e where e.value->>'image'='luke-media:'||a.path or e.value->>'audio'='luke-media:'||a.path))
$$;

create or replace function public.luke_door_at(c jsonb,p_day integer) returns jsonb
language sql immutable set search_path='' as $$
  select value from jsonb_array_elements(c->'doors') where (value->>'day')::integer=p_day limit 1
$$;

create or replace function public.luke_entry_points(d jsonb,e public.luke_entries) returns numeric
language sql stable security definer set search_path='' as $$
  select case e.block
    when 'number' then greatest(0,3-(select count(*)-1 from public.luke_entries o where o.calendar_id=e.calendar_id
      and o.day=e.day and o.block='number' and o.value->'number'=e.value->'number'))::numeric
    when 'memory' then case when e.seconds is null then 0 else round(3*(1+greatest(0,coalesce((d->'memory'->>'timeLimit')::numeric,120)-e.seconds)
      /coalesce((d->'memory'->>'timeLimit')::numeric,120)),2) end
    when 'puzzle' then case when e.seconds is null then 0 else round(3*(1+greatest(0,coalesce((d->'puzzle'->>'timeLimit')::numeric,120)-e.seconds)
      /coalesce((d->'puzzle'->>'timeLimit')::numeric,120)),2) end
    else 0 end
$$;

-- Egen status for en luke: egne innsendinger og (etter eget valg) fordelingen av tallene.
create or replace function public.luke_entry_state(p_calendar_id text,p_day integer,p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'entries',coalesce((select jsonb_object_agg(e.block,jsonb_build_object('value',e.value,'seconds',e.seconds,'rank',e.rank,
      'points',public.luke_entry_points(public.luke_door_at(c.document,e.day),e)))
      from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day),'{}'),
    'numbers',case when exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='number')
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'number' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='number' group by 1) t) else null end)
  from public.luke_calendars c where c.id=p_calendar_id
$$;

create or replace function public.get_luke_entries(p_calendar_id text,p_day integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  return public.luke_entry_state(p_calendar_id,p_day,uid);
end $$;

-- Memory og puslespill: klokka starter på tjeneren.
create or replace function public.start_luke_game(p_calendar_id text,p_day integer,p_block text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('memory','puzzle') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke spillet.'; end if;
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp) values(p_calendar_id,uid,p_day,'game:'||p_block) on conflict do nothing;
  select started_at into started from public.luke_timed_starts where calendar_id=p_calendar_id and user_id=uid and day=p_day and grp='game:'||p_block;
  return jsonb_build_object('startedAt',started,'now',clock_timestamp(),'seconds',coalesce((d->p_block->>'timeLimit')::integer,120));
end $$;

create or replace function public.submit_luke_entry(p_calendar_id text,p_day integer,p_block text,p_value jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz; elapsed numeric; time_limit integer;
  body text; image text; audio text;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('number','challenge','memory','puzzle') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'; end if;
  if jsonb_typeof(p_value) is distinct from 'object' then raise exception 'Ugyldig innsending.'; end if;
  if p_block='number' then
    if p_value->>'number' !~ '^[1-5]$' then raise exception 'Velg et tall fra 1 til 5.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'number',jsonb_build_object('number',(p_value->>'number')::integer))
      on conflict do nothing;
  elsif p_block='challenge' then
    body:=left(coalesce(trim(p_value->>'text'),''),3000);
    image:=nullif(p_value->>'image',''); audio:=nullif(p_value->>'audio','');
    if body='' and image is null and audio is null then raise exception 'Skriv noe, eller legg ved et bilde eller en lyd.'; end if;
    if (image is not null and not exists(select 1 from public.luke_media m where 'luke-media:'||m.path=image and m.calendar_id=p_calendar_id
        and m.user_id=uid and m.day=p_day and m.scope='reply' and m.uploaded_at is not null and not m.deleting and m.mime_type like 'image/%'))
      or (audio is not null and not exists(select 1 from public.luke_media m where 'luke-media:'||m.path=audio and m.calendar_id=p_calendar_id
        and m.user_id=uid and m.day=p_day and m.scope='reply' and m.uploaded_at is not null and not m.deleting and m.mime_type like 'audio/%')) then
      raise exception 'Vedlegget er ikke tilgjengelig. Legg det til på nytt.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'challenge',
      jsonb_build_object('text',body,'image',image,'audio',audio))
      on conflict(calendar_id,user_id,day,block) do update set value=excluded.value,updated_at=now();
  else
    time_limit:=coalesce((d->p_block->>'timeLimit')::integer,120);
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:'||p_block;
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    elapsed:=round(extract(epoch from (clock_timestamp()-started))::numeric,3);
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block)
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,p_block,'{}',least(elapsed,time_limit))
      on conflict do nothing;
  end if;
  return public.luke_entry_state(p_calendar_id,p_day,uid);
end $$;

-- Eieren rangerer innsendingene til dagens utfordring (1 = best, null = ingen plass).
create or replace function public.rank_luke_entry(p_calendar_id text,p_day integer,p_user uuid,p_rank integer) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform public.luke_require_user();
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan rangere.' using errcode='42501'; end if;
  if p_rank is not null and p_rank not between 1 and 99 then raise exception 'Ugyldig plassering.'; end if;
  update public.luke_entries set rank=p_rank where calendar_id=p_calendar_id and day=p_day and block='challenge' and user_id=p_user;
end $$;

create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; m record;
  people jsonb:='[]'; days jsonb; total integer; answered integer; correct integer; unlocked integer; points numeric;
  lim integer; own boolean; opened jsonb; answers jsonb; streak integer; best_streak integer; item record;
  opened_at jsonb; open_delay numeric; today_total integer; today_answered integer; today_has boolean:=false;
  entry_points numeric; entries jsonb; today_entries integer; today_entries_done integer;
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
    select coalesce(to_jsonb(p.opened),'[]'),coalesce(p.opened_at,'{}') into opened,opened_at from public.luke_progress p where p.calendar_id=p_calendar_id and p.user_id=m.user_id;
    opened:=coalesce(opened,'[]'); opened_at:=coalesce(opened_at,'{}');
    -- Konkurranser med innsending (tall, utfordring, memory, puslespill).
    select coalesce(sum(public.luke_entry_points(public.luke_door_at(c.document,e.day),e)),0),
      coalesce(jsonb_agg(jsonb_build_object('day',e.day,'block',e.block,'points',public.luke_entry_points(public.luke_door_at(c.document,e.day),e),
        'seconds',e.seconds,'rank',e.rank)||case when own or m.user_id=uid then jsonb_build_object('value',e.value) else '{}'::jsonb end order by e.day,e.block),'[]')
      into entry_points,entries from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=m.user_id and e.day<=lim;
    points:=points+entry_points;
    select count(*) filter(where public.luke_door_at(c.document,lim) ? b),
      count(*) filter(where public.luke_door_at(c.document,lim) ? b and exists(select 1 from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.user_id=m.user_id and e.day=lim and e.block=b))
      into today_entries,today_entries_done from unnest(array['number','challenge','memory','puzzle']) b;
    today_has:=today_has or today_entries>0;
    -- Morgenfugl: snitt minutter fra luka ble tilgjengelig (00:00 norsk tid) til første åpning.
    select round(avg(extract(epoch from (v::timestamptz - make_timestamptz((c.document->>'year')::integer,12,k::integer,0,0,0,'Europe/Oslo')))/60)::numeric,1)
      into open_delay from jsonb_each_text(opened_at) e(k,v) where k ~ '^([1-9]|1[0-9]|2[0-4])$';
    -- Dagens konkurranse: har personen svart på alt som finnes i dagens luke?
    select count(*)::integer,count(a.question_key)::integer into today_total,today_answered
      from jsonb_array_elements(c.document->'doors') d
      cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n)
      left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id
        and a.question_key=public.luke_question_key((d->>'day')::integer,n::integer-1,q)
      where (d->>'day')::integer=lim;
    today_has:=today_has or today_total>0;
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
      'name',m.name,'avatar',m.avatar,'streak',streak,'bestStreak',best_streak,'openDelay',open_delay,'todayDone',today_total+today_entries>0 and today_answered=today_total and today_entries_done=today_entries,'entries',entries,'self',m.user_id=uid,'joinedAt',m.joined_at,'openedCount',jsonb_array_length(opened),
      'opened',case when own then opened else '[]'::jsonb end,
      'summary',jsonb_build_object('total',total,'answered',answered,'correct',correct,'points',points,'unlocked',unlocked,'days',days)) ||
      case when own then jsonb_build_object('email',m.email,'role',case when m.collaborator then 'collaborator' else 'recipient' end) else '{}'::jsonb end ||
      case when c.owner_id=uid then jsonb_build_object('answers',answers) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('owner',own,'available',lim,'todayCompetition',today_has,'participants',people);
end $$;

revoke all on function public.luke_door_at(jsonb,integer),public.luke_entry_points(jsonb,public.luke_entries),public.luke_entry_state(text,integer,uuid),
  public.get_luke_entries(text,integer),public.start_luke_game(text,integer,text),public.submit_luke_entry(text,integer,text,jsonb),
  public.rank_luke_entry(text,integer,uuid,integer),public.get_luke_participants(text),public.luke_door_media(jsonb),
  public.luke_media_can_read(text),public.luke_media_can_remove(text),public.luke_guard_calendar_media() from public,anon,authenticated;
grant execute on function public.get_luke_entries(text,integer),public.start_luke_game(text,integer,text),public.submit_luke_entry(text,integer,text,jsonb),
  public.rank_luke_entry(text,integer,uuid,integer),public.get_luke_participants(text),public.luke_media_can_read(text),public.luke_media_can_remove(text) to authenticated;
notify pgrst,'reload schema';
commit;
