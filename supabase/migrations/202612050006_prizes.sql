-- Premie: en luke kan ha en premie (door.prize = {places, door}) til de beste den dagen (1. plass alene eller topp 2–10),
-- etter poengene i «Gårsdagens resultater». Premien sendes aldri til mottakerne i kalenderen; vinnerne henter den
-- med get_luke_prizes når dagen er over. Den som har fått premien, beholder den (luke_prize_claims), også om lista endres senere.
begin;

create table if not exists public.luke_prize_claims (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day integer not null check(day between 1 and 24),
  rank integer not null check(rank between 1 and 999),
  claimed_at timestamptz not null default now(),
  primary key(calendar_id,user_id,day)
);
alter table public.luke_prize_claims enable row level security;
revoke all on public.luke_prize_claims from public,anon,authenticated;

-- Mottakerne får kalenderen uten premiene.
create or replace function public.luke_public_document(c jsonb,p_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare d jsonb; ds jsonb:='[]'; e jsonb; ex jsonb; k text; idx integer; lim integer;
begin
  lim:=public.luke_available_day((c->>'year')::integer);
  for d in select value from jsonb_array_elements(c->'doors') loop
    if (d->>'day')::integer>lim then
      ds:=ds||jsonb_build_array(jsonb_build_object('day',(d->>'day')::integer,'kind','message','title','','body',''));
    else
      ex:='{}';
      for k,e in select * from jsonb_each(coalesce(d->'extra','{}')) loop
        idx:=jsonb_array_length(public.luke_primary_questions(d,c));
        if k='quiz:3' then idx:=idx+jsonb_array_length(public.luke_primary_questions(d->'extra'->'quiz:2',c)); end if;
        if k like 'quiz:%' then e:=(e-'quiz'-'showCalendarQuiz'-'questions')||jsonb_build_object('questions',public.luke_safe_questions(e,c,(d->>'day')::integer,idx)); end if;
        ex:=ex||jsonb_build_object(k,e);
      end loop;
      ds:=ds||jsonb_build_array((d-'quiz'-'showCalendarQuiz'-'questions'-'extra'-'prize')||
        jsonb_build_object('questions',public.luke_safe_questions(d,c,(d->>'day')::integer,0))||
        case when d ? 'extra' then jsonb_build_object('extra',ex) else '{}'::jsonb end);
    end if;
  end loop;
  return (c-'doors'-'quiz'-'remote'-'receivedSourceId')||jsonb_build_object('id',p_id,'access','received','demo',false,'doors',ds,'remote',true,'serverAvailableDay',lim);
end $$;

-- Bilder og lyd i premiene (egen liste: mottakerne kan bare lese dem når de har vunnet premien).
create or replace function public.luke_prize_media(c jsonb) returns table(source text,day integer)
language sql immutable set search_path='' as $$
  select v.source,(d->>'day')::integer from jsonb_array_elements(c->'doors') d
  cross join lateral (select d->'prize'->'door' as payload union all
    select value from jsonb_each(case when jsonb_typeof(d->'prize'->'door'->'extra')='object' then d->'prize'->'door'->'extra' else '{}'::jsonb end)) p
  cross join lateral (
    select p.payload->>'image' source union all
    select p.payload->>'audio' union all
    select p.payload->'scratch'->>'image'
  ) v where jsonb_typeof(d->'prize'->'door')='object' and v.source like 'luke-media:%'
$$;

create or replace function public.luke_guard_calendar_media() returns trigger
language plpgsql security definer set search_path='' as $$
declare attachment record; d jsonb; k text; e jsonb; allowed text[]; p jsonb;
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
        or exists(select 1 from jsonb_array_elements_text(d->'contentOrder') id where id !~ '^(giftcard|image|audio|video|link|map|quiz|activity|scratch)(:[23])?$|^(number|challenge|memory|puzzle|collect|reaction|steal|teams|either|whack|spot|luck|shell|rps|effect)$'
          or (strpos(id,':')>0 and not coalesce(d->'extra','{}') ? id))
        or (select count(distinct id) from jsonb_array_elements_text(d->'contentOrder') id)<>jsonb_array_length(d->'contentOrder') then raise exception 'Ugyldig rekkefølge på innholdsbokser.'; end if;
    end if;
    -- Premien: bare vanlig innhold (ingen konkurranser), til 1.–10. plass.
    if d ? 'prize' then
      p:=d->'prize';
      if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'door') is distinct from 'object'
        or coalesce(p->>'places','') !~ '^([1-9]|10)$'
        or exists(select 1 from jsonb_object_keys(p) field where field not in ('places','door'))
        or exists(select 1 from jsonb_object_keys(p->'door') field where field not in ('day','kind','title','body','contentOrder','extra','giftCard','image','imageAlt','audio','videoUrl','link','map','activity','scratch'))
        or p->'door'->>'day' is distinct from d->>'day' or length(coalesce(p->'door'->>'body',''))>6000
        or (p->'door' ? 'contentOrder' and (jsonb_typeof(p->'door'->'contentOrder') is distinct from 'array' or jsonb_array_length(p->'door'->'contentOrder')>24
          or exists(select 1 from jsonb_array_elements_text(p->'door'->'contentOrder') id where id !~ '^(giftcard|image|audio|video|link|map|activity|scratch)(:[23])?$'
            or (strpos(id,':')>0 and not coalesce(p->'door'->'extra','{}') ? id))))
        then raise exception 'Ugyldig premie.'; end if;
      if p->'door' ? 'extra' then
        if jsonb_typeof(p->'door'->'extra') is distinct from 'object' then raise exception 'Ugyldig premie.'; end if;
        for k,e in select * from jsonb_each(p->'door'->'extra') loop
          if k !~ '^(giftcard|image|audio|video|link|map|activity|scratch):[23]$' or jsonb_typeof(e) is distinct from 'object'
            or e ? 'extra' or e->>'day' is distinct from d->>'day' or e->>'kind' is distinct from 'message'
            or e->>'title' is distinct from '' or e->>'body' is distinct from ''
            or e->'contentOrder' is distinct from jsonb_build_array(split_part(k,':',1)) then raise exception 'Ugyldig premie.'; end if;
          allowed:=array['day','kind','title','body','contentOrder']||case split_part(k,':',1)
            when 'giftcard' then array['giftCard'] when 'image' then array['image','imageAlt'] when 'audio' then array['audio']
            when 'video' then array['videoUrl'] when 'link' then array['link'] when 'activity' then array['activity'] when 'scratch' then array['scratch'] when 'map' then array['map'] end;
          if exists(select 1 from jsonb_object_keys(e) field where not field=any(allowed)) then raise exception 'Ugyldig premie.'; end if;
        end loop;
      end if;
    end if;
  end loop;
  perform 1 from public.luke_media where path in (
    select substring(source from 12) from public.luke_door_media(new.document) union all
    select substring(source from 12) from public.luke_prize_media(new.document)) order by path for share;
  for attachment in select * from public.luke_door_media(new.document) union all select * from public.luke_prize_media(new.document) loop
    if not exists(select 1 from public.luke_media where path=substring(attachment.source from 12) and calendar_id=new.id
      and day=attachment.day and scope='door' and user_id=new.owner_id and uploaded_at is not null and not deleting) then
      raise exception 'Vedlegget er ikke tilgjengelig for denne luka. Legg det til på nytt.'; end if;
  end loop;
  return new;
end $$;

-- Mottakerne kan lese bilder og lyd i en premie bare når de har vunnet den.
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
        (a.scope='door' and a.uploaded_at is not null and exists(
         select 1 from public.luke_prize_claims w where w.calendar_id=c.id and w.user_id=auth.uid() and w.day=a.day) and exists(
         select 1 from public.luke_prize_media(c.document) v where v.day=a.day and v.source='luke-media:'||a.path)) or
        (a.scope='reply' and a.user_id=auth.uid())))))
$$;

-- Premiene du har vunnet i kalenderen: [{day, rank, places, door}].
-- Plasseringen er den samme som i «Gårsdagens resultater»: poengene den dagen blant dem som gjorde noe (lagkampen alene teller ikke).
-- Premien deles ut når dagen er over, og venter så lenge noen innsendinger til utfordringen ikke har fått poeng eller plass.
create or replace function public.get_luke_prizes(p_calendar_id text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; d jsonb; n integer; places integer; r integer;
  all_scores jsonb; result jsonb:='[]';
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  if c.id is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if not exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid) then
    if public.luke_can_edit(p_calendar_id) then return '[]'::jsonb; end if;
    raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  for d in select value from jsonb_array_elements(c.document->'doors')
    where jsonb_typeof(value->'prize'->'door')='object' and (value->>'day')::integer between 1 and 24
      and now()>=make_timestamptz((c.document->>'year')::integer,12,(value->>'day')::integer,0,0,0,'Europe/Oslo')+interval '1 day'
    order by (value->>'day')::integer loop
    n:=(d->>'day')::integer;
    places:=case when d->'prize'->>'places' ~ '^([1-9]|10)$' then (d->'prize'->>'places')::integer else 1 end;
    select w.rank into r from public.luke_prize_claims w where w.calendar_id=p_calendar_id and w.user_id=uid and w.day=n;
    if r is null then
      -- Venter på at avsenderen gir poeng eller plass til alle innsendingene i utfordringen.
      if jsonb_typeof(d->'challenge')='object' and exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.day=n
          and e.block='challenge' and e.rank is null and e.score is null
          and not exists(select 1 from public.luke_collaborators x where x.calendar_id=p_calendar_id and x.user_id=e.user_id)) then continue; end if;
      if all_scores is null then
        select coalesce(jsonb_agg(to_jsonb(s)),'[]') into all_scores from public.luke_scores_cached(p_calendar_id) s;
      end if;
      with s as (
        select x.user_id,x.block,x.points,x.done from jsonb_to_recordset(all_scores) x(user_id uuid,day integer,block text,points integer,done boolean) where x.day=n
      ), p as (
        select s.user_id,coalesce(sum(s.points) filter(where s.done),0) pts from s group by s.user_id having bool_or(s.done and s.block<>'teams')
      ), ranked as (select p.user_id,rank() over(order by p.pts desc)::integer place from p)
      select ranked.place into r from ranked where ranked.user_id=uid;
      if r is null or r>places then continue; end if;
      insert into public.luke_prize_claims(calendar_id,user_id,day,rank) values(p_calendar_id,uid,n,r) on conflict do nothing;
    end if;
    result:=result||jsonb_build_array(jsonb_build_object('day',n,'rank',r,'places',places,'door',d->'prize'->'door'));
  end loop;
  return result;
end $$;

revoke all on function public.luke_public_document(jsonb,text),public.luke_prize_media(jsonb),public.luke_guard_calendar_media(),
  public.luke_media_can_read(text),public.get_luke_prizes(text) from public,anon,authenticated;
grant execute on function public.luke_media_can_read(text),public.get_luke_prizes(text) to authenticated;
notify pgrst,'reload schema';
commit;
