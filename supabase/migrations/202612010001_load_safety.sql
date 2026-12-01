-- Belastning (1. desember): når mange spiller samtidig, ble kall avbrutt etter 8 s («statement timeout»).
-- 1) submit_luke_entry: innsendingen lagres selv om poengutregningen etterpå tar for lang tid (før gikk svaret tapt).
--    Reaksjonstid: et målt resultat kan sendes på nytt innen 7 dager (tiden måles på telefonen).
-- 2) get_luke_participants: poengene for hele kalenderen mellomlagres i inntil 20 s (luke_score_cache),
--    så hver telefon ikke regner ut alt på nytt. Bare én om gangen regner ut; de andre får forrige utregning.
--    Dagens poeng (luke_entry_state ved innsending) regnes fortsatt ut ferskt.
begin;

create table if not exists public.luke_score_cache (
  calendar_id text primary key references public.luke_calendars(id) on delete cascade,
  computed_at timestamptz not null,
  data jsonb not null
);
alter table public.luke_score_cache enable row level security;
revoke all on public.luke_score_cache from public,anon,authenticated;

create or replace function public.luke_scores_cached(p_calendar_id text)
returns table(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean)
language plpgsql volatile security definer set search_path='' as $$
declare hit public.luke_score_cache; fresh jsonb;
  ttl numeric:=coalesce(nullif(current_setting('luke.score_cache_seconds',true),'')::numeric,20);
begin
  if ttl>0 then
    select * into hit from public.luke_score_cache c where c.calendar_id=p_calendar_id;
    -- Fersk nok, eller noen andre regner ut akkurat nå: bruk forrige utregning.
    if hit.calendar_id is not null and (hit.computed_at>clock_timestamp()-make_interval(secs=>ttl::float8)
        or not pg_try_advisory_xact_lock(hashtext('luke_scores:'||p_calendar_id))) then
      return query select x.* from jsonb_to_recordset(hit.data) x(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean);
      return;
    end if;
  end if;
  select coalesce(jsonb_agg(to_jsonb(s)),'[]') into fresh from public.luke_scores(p_calendar_id) s;
  if ttl>0 then
    insert into public.luke_score_cache(calendar_id,computed_at,data) values(p_calendar_id,clock_timestamp(),fresh)
      on conflict (calendar_id) do update set computed_at=excluded.computed_at,data=excluded.data;
  end if;
  return query select x.* from jsonb_to_recordset(fresh) x(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean);
end $$;
revoke all on function public.luke_scores_cached(text) from public,anon,authenticated;

create or replace function public.submit_luke_entry(p_calendar_id text,p_day integer,p_block text,p_value jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz; elapsed numeric; time_limit integer;
  body text; image text; audio text; ms numeric; ok boolean; misses integer;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('number','challenge','memory','puzzle','collect','reaction','steal','either','whack','spot') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'; end if;
  if jsonb_typeof(p_value) is distinct from 'object' then raise exception 'Ugyldig innsending.'; end if;
  if p_block='number' then
    if p_value->>'number' !~ '^[1-5]$' then raise exception 'Velg et tall fra 1 til 5.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'number',jsonb_build_object('number',(p_value->>'number')::integer))
      on conflict do nothing;
  elsif p_block='collect' then
    -- Avsenderen velger 2–20 bokser; verdiene fordeles jevnt fra 100 og ned (rundet til nærmeste 10, eller 5 ved over 10 bokser).
    if coalesce(p_value->>'box','') !~ '^[0-9]{1,3}$' or not exists(
      select 1 from generate_series(0,coalesce(case when d->'collect'->>'boxes' ~ '^([2-9]|1[0-9]|20)$' then (d->'collect'->>'boxes')::integer end,10)-1) i
      cross join (select coalesce(case when d->'collect'->>'boxes' ~ '^([2-9]|1[0-9]|20)$' then (d->'collect'->>'boxes')::integer end,10) n) k
      where round(100.0*(k.n-i)/k.n/case when k.n>10 then 5 else 10 end)*case when k.n>10 then 5 else 10 end=(p_value->>'box')::integer) then raise exception 'Velg en av boksene.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'collect',jsonb_build_object('box',(p_value->>'box')::integer))
      on conflict do nothing;
  elsif p_block='either' then
    if coalesce(p_value->>'choice','') not in ('a','b') then raise exception 'Velg et av alternativene.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'either',jsonb_build_object('choice',p_value->>'choice'))
      on conflict do nothing;
  elsif p_block='steal' then
    if coalesce(p_value->>'choice','') not in ('share','steal') then raise exception 'Velg «Del» eller «Stjel».'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'steal',jsonb_build_object('choice',p_value->>'choice'))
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
      on conflict do nothing;
  elsif p_block='reaction' then
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:reaction';
    if started is null then raise exception 'Start før du sender inn.' using errcode='42501'; end if;
    elapsed:=extract(epoch from (clock_timestamp()-started))::numeric;
    ms:=case when p_value->>'ms' ~ '^[0-9]{1,5}(\.[0-9]+)?$' then round((p_value->>'ms')::numeric) end;
    -- Godkjent bare når riktig figur ble trykket, tiden er menneskelig mulig (100 ms–10 s),
    -- figurene kan ha vist seg (minst 2,5 s etter start; de kommer etter 3–5 s). Tiden måles på telefonen; et resultat som
    -- ikke kom fram (nettfeil), kan sendes på nytt innen 7 dager.
    ok:=coalesce((p_value->>'correct')::boolean,false) and ms between 100 and 10000 and elapsed>=2.5 and elapsed<=604800;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'reaction',
      jsonb_build_object('ok',ok,'ms',case when ok then ms end,'reason',case when ok then null when coalesce((p_value->>'early')::boolean,false) then 'early' when elapsed>604800 then 'late' else 'wrong' end),
      case when ok then ms/1000 end)
      on conflict do nothing;
  elsif p_block='whack' then
    time_limit:=case when d->'whack'->>'timeLimit' ~ '^[0-9]{1,4}$' then (d->'whack'->>'timeLimit')::integer else 30 end;
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:whack';
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    -- Resultatet sendes når spilletiden er ute (litt slingringsmonn for klokka på enheten).
    if extract(epoch from (clock_timestamp()-started))<time_limit-2 then raise exception 'Spillet er ikke ferdig ennå.'; end if;
    if coalesce(p_value->>'hits','') !~ '^[0-9]{1,3}$' or coalesce(p_value->>'elves','') !~ '^[0-9]{1,3}$'
      or (p_value->>'hits')::integer>round(64*time_limit/30.0) or (p_value->>'elves')::integer>round(32*time_limit/30.0) then raise exception 'Ugyldig resultat.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'whack',
      jsonb_build_object('hits',(p_value->>'hits')::integer,'elves',(p_value->>'elves')::integer))
      on conflict do nothing;
  elsif p_block='spot' then
    time_limit:=case when d->'spot'->>'timeLimit' ~ '^[0-9]{1,4}$' then (d->'spot'->>'timeLimit')::integer else 30 end;
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:spot';
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    elapsed:=public.luke_fair_seconds(round(extract(epoch from (clock_timestamp()-started))::numeric,3),p_value->>'clientSeconds');
    -- Hvert feil trykk tar 1 sekund av tiden (tiden går ut tidligere).
    misses:=case when p_value->>'misses' ~ '^[0-9]{1,3}$' then least(50,(p_value->>'misses')::integer) else 0 end;
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block='spot')
      and elapsed+misses>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'spot',jsonb_build_object('misses',misses),least(elapsed+misses,time_limit))
      on conflict do nothing;
  else
    time_limit:=coalesce((d->p_block->>'timeLimit')::integer,120);
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:'||p_block;
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    -- Tiden måles på telefonen (fra spillet vises til det er løst), så ventetid på nettet ikke teller.
    elapsed:=public.luke_fair_seconds(round(extract(epoch from (clock_timestamp()-started))::numeric,3),p_value->>'clientSeconds');
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block)
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,p_block,'{}',least(elapsed,time_limit))
      on conflict do nothing;
  end if;
  -- Innsendingen over er lagret uansett: tar poengutregningen for lang tid (travel database),
  -- returneres en enkel tilstand i stedet for at hele kallet (og svaret) avbrytes.
  begin
    return public.luke_entry_state(p_calendar_id,p_day,uid);
  exception when query_canceled then
    return jsonb_build_object('partial',true,
      'entries',coalesce((select jsonb_object_agg(e.block,jsonb_build_object('value',e.value,'seconds',e.seconds,'rank',e.rank,'points',0))
        from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day),'{}'),
      'started',coalesce((select jsonb_object_agg(substr(s.grp,6),s.started_at) from public.luke_timed_starts s
        where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp like 'game:%'),'{}'),
      'scores','{}'::jsonb,'now',clock_timestamp());
  end;
end $$;

create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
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
  select coalesce(jsonb_agg(to_jsonb(s)),'[]') into all_scores from public.luke_scores_cached(p_calendar_id) s;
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

grant execute on function public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
grant execute on function public.get_luke_participants(text) to authenticated;
notify pgrst,'reload schema';
commit;
