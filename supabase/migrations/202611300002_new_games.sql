-- Nye konkurranser: «Treff nissen» (door.whack: grid, timeLimit) og «Finn forskjellen» (door.spot: character,
-- part, variant, timeLimit), og ordgåte (setningsgåte med letters=true, der bokstavene stokkes).
-- Treff nissen: klienten sender antall nisser (0–50) og alver (0–10) som ble truffet når spilletiden er ute;
-- poeng = maks × nisser/50 − minus × alver/10. Finn forskjellen er et spill på tid (som memory), og hvert
-- feil trykk gir 3 sekunder ekstra. Eksisterende data er uendret.
begin;

alter table public.luke_entries drop constraint if exists luke_entries_block_check;
alter table public.luke_entries add constraint luke_entries_block_check check(block in ('number','challenge','memory','puzzle','collect','reaction','steal','either','whack','spot'));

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
        or exists(select 1 from jsonb_array_elements_text(d->'contentOrder') id where id !~ '^(giftcard|image|audio|video|link|map|quiz|activity|scratch)(:[23])?$|^(number|challenge|memory|puzzle|collect|reaction|steal|teams|either|whack|spot|effect)$'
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
    select p.payload->'puzzle'->>'image' union all
    select p.payload->'reaction'->>'target' union all
    select p.payload->b->>f from unnest(array['number','challenge','memory','puzzle','collect','reaction','steal','either','whack','spot']) b cross join unnest(array['explanationImage','explanationAudio']) f
      where jsonb_typeof(p.payload->b)='object'
  ) v where v.source like 'luke-media:%'
$$;

create or replace function public.luke_masked_question(q jsonb,k text) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('type','text','title',case when q->>'letters'='true' then 'Ordgåte' when q->>'sentence'='true' then 'Setningsgåte' else 'Tidsquiz' end,
    'options','[]'::jsonb,'answerIndex',0,'acceptedAnswers','[]'::jsonb,
    'explanation','','masked',true,'timeLimit',q->'timeLimit','timedGroup',coalesce(q->>'timedGroup','quiz'),
    'remote',jsonb_build_object('key',k,'multiple',false))||
    case when q->>'sentence'='true' then jsonb_build_object('sentence',true) else '{}'::jsonb end||
    case when q->>'letters'='true' then jsonb_build_object('letters',true) else '{}'::jsonb end||
    case when q->>'maxScore' ~ '^[0-9]{1,3}$' then jsonb_build_object('maxScore',q->'maxScore') else '{}'::jsonb end||
    case when q->>'minusScore' ~ '^[0-9]{1,3}$' then jsonb_build_object('minusScore',q->'minusScore') else '{}'::jsonb end
$$;

create or replace function public.luke_scores(p_calendar_id text,p_day integer default null)
returns table(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean)
language sql stable security definer set search_path='' as $$
with cal as (
  select c.id,c.document doc,public.luke_available_day((c.document->>'year')::integer) lim from public.luke_calendars c where c.id=p_calendar_id
), people as (
  select m.user_id from public.luke_members m where m.calendar_id=p_calendar_id
    and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
), members as (select count(*)::integer n from people
), doors as (
  select (d->>'day')::integer as day,d,cal.doc from cal cross join jsonb_array_elements(cal.doc->'doors') d
  where (d->>'day')::integer between 1 and cal.lim and (p_day is null or (d->>'day')::integer=p_day)
), slots as (
  select doors.day,s.slot,s.ord,public.luke_primary_questions(case when s.slot='quiz' then doors.d else doors.d->'extra'->s.slot end,doors.doc) qs
  from doors cross join (values('quiz',1),('quiz:2',2),('quiz:3',3)) s(slot,ord)
), offsets as (
  select s.*,coalesce(sum(jsonb_array_length(s.qs)) over(partition by s.day order by s.ord rows between unbounded preceding and 1 preceding),0)::integer off
  from slots s
), quiz_blocks as (
  select o.day,o.slot block,jsonb_array_length(o.qs) n,
    (select max((q->>'timeLimit')::numeric) from jsonb_array_elements(o.qs) q where q->>'timeLimit' ~ '^[0-9]{1,4}$') lim,
    (select coalesce(q->>'timedGroup','quiz') from jsonb_array_elements(o.qs) q where q->>'timeLimit' ~ '^[0-9]{1,4}$' limit 1) grp,
    public.luke_score_setting(o.qs->0->>'maxScore',100) mx,public.luke_score_setting(o.qs->0->>'minusScore',0) mn,
    (select array_agg(public.luke_question_key(o.day,o.off+t.n::integer-1,t.q)) from jsonb_array_elements(o.qs) with ordinality t(q,n)) keys
  from offsets o where jsonb_array_length(o.qs)>0
), quiz_rows as (
  select p.user_id,b.day,b.block,b.n,b.lim,b.mx,b.mn,
    count(a.question_key)::integer answered,
    count(a.question_key) filter(where coalesce((a.result->>'correct')::boolean,false))::integer correct,
    max((a.result->>'seconds')::numeric) secs,
    (select s.started_at from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=p.user_id and s.day=b.day and s.grp=b.grp) started
  from quiz_blocks b cross join people p
  left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=p.user_id and a.question_key=any(b.keys)
  group by p.user_id,b.day,b.block,b.n,b.lim,b.mx,b.mn,b.grp
), quiz_scored as (
  select r.user_id,r.day,r.block,r.mx,r.mn,
    r.answered>=r.n or (r.lim is not null and r.started is not null and now()>r.started+make_interval(secs=>(r.lim+5)::float8)) done,
    r.correct::numeric/r.n share,
    (r.n-r.correct)::numeric/r.n fail,
    case when r.lim is not null and r.answered>=r.n then least(r.secs,r.lim) end secs,
    null::integer fixed,
    r.lim is not null timed,r.lim,
    case when r.answered>=r.n then least(r.secs,r.lim) else r.lim end tsecs,
    false hold
  from quiz_rows r
), entry_blocks as (
  select doors.day,b.block,doors.d->b.block cfg from doors cross join unnest(array['number','challenge','memory','puzzle','collect','reaction','whack','spot']) b(block)
  where jsonb_typeof(doors.d->b.block)='object' and (b.block<>'puzzle' or coalesce(doors.d->'puzzle'->>'image','')<>'')
    and (b.block<>'spot' or coalesce(doors.d->'spot'->>'part','')<>'')
), entry_rows as (
  select p.user_id,b.day,b.block,b.cfg,e.value,e.seconds esecs,e.rank,e.user_id is not null sent,
    public.luke_score_setting(b.cfg->>'maxScore',100) mx,public.luke_score_setting(b.cfg->>'minusScore',0) mn,
    case when b.cfg->>'timeLimit' ~ '^[0-9]{1,4}$' then (b.cfg->>'timeLimit')::numeric else 120 end lim,
    (select s.started_at from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=p.user_id and s.day=b.day and s.grp='game:'||b.block) started,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='number') num_total,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='number' and o.value->'number'=e.value->'number') num_same,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank is not null) ranked,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank>e.rank) ranked_below,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank=e.rank) ranked_same,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='collect' and o.value->'box'=e.value->'box') box_same,
    (select s.started_at from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=p.user_id and s.day=b.day and s.grp='game:reaction') reaction_started
  from entry_blocks b cross join people p
  left join public.luke_entries e on e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=b.day and e.block=b.block
), entry_scored as (
  select r.user_id,r.day,r.block,r.mx,r.mn,
    case when r.block in ('memory','puzzle','spot') then r.sent or (r.started is not null and now()>r.started+make_interval(secs=>(r.lim+5)::float8))
      -- Treff nissen: ferdig når resultatet er sendt, eller et minutt etter at spilletiden var ute (da 0 poeng).
      when r.block='whack' then r.sent or (r.started is not null and now()>r.started+make_interval(secs=>(r.lim+60)::float8))
      when r.block='reaction' then r.sent or (r.reaction_started is not null and now()>r.reaction_started+interval '40 seconds') else r.sent end done,
    case when r.block in ('memory','puzzle','spot') and r.sent then 1::numeric
      -- Reaksjonstid: 250 ms eller raskere gir full fart, 1,8 s eller tregere gir bunnen (0,2).
      when r.block='reaction' and r.sent and r.value->>'ok'='true' then 0.2+0.8*least(1,greatest(0,(1.8-(r.value->>'ms')::numeric/1000)/1.55))
      else 0::numeric end share,
    case when r.block in ('memory','puzzle','reaction','spot') and not (r.sent and coalesce(r.value->>'ok','true')='true') then 1::numeric else 0::numeric end fail,
    case when r.block in ('memory','puzzle','spot') then least(r.esecs,r.lim) end secs,
    case r.block
      when 'number' then case when not r.sent or r.num_same=0 or r.num_total=0 then 0
        when r.num_same=r.num_total then round(r.mx*(100.0/r.num_same)/100)::integer
        else round(r.mx*(100-r.num_same*100.0/r.num_total)/100)::integer end
      when 'challenge' then case when not r.sent or r.rank is null then 0 when r.ranked<=1 then r.mx
        else round(r.mx*(0.2+0.8*(r.ranked_below+0.5*(r.ranked_same-1))/(r.ranked-1)))::integer end
      -- Poengsamling: boksens verdi (skalert til maks) hvis ingen andre valgte samme boks, ellers 0.
      when 'collect' then case when not r.sent or r.box_same<>1 then 0 else round(r.mx*(r.value->>'box')::numeric/100)::integer end
      -- Treff nissen: andelen av de 50 nissene som ble truffet, minus en tidel av minuspoengene per alv.
      when 'whack' then case when not r.sent then 0 else round(r.mx*least(50,(r.value->>'hits')::numeric)/50-r.mn*least(10,(r.value->>'elves')::numeric)/10)::integer end
    end fixed,
    r.block in ('memory','puzzle','spot') timed,r.lim,
    case when r.sent then least(r.esecs,r.lim) else r.lim end tsecs,
    false hold
  from entry_rows r
), steal_scored as (
  -- Del eller stjel: poengene avgjøres når dagen er over (paret kan byttes om partneren ikke svarte).
  select s.user_id,doors.day,'steal'::text block,public.luke_score_setting(doors.d->'steal'->>'maxScore',100) mx,0 mn,
    s.choice is not null or s.ended done,0::numeric share,0::numeric fail,null::numeric secs,
    case when not s.ended or s.choice is null then 0
      when s.choice='share' and coalesce(s.other,'share')='share' then round(public.luke_score_setting(doors.d->'steal'->>'maxScore',100)/2.0)::integer
      when s.choice='steal' and coalesce(s.other,'share')='share' then public.luke_score_setting(doors.d->'steal'->>'maxScore',100)
      else 0 end fixed,
    false timed,120::numeric lim,null::numeric tsecs,not s.ended hold
  from doors cross join lateral public.luke_steal_pairs(p_calendar_id,doors.day) s
  where jsonb_typeof(doors.d->'steal')='object'
), either_rows as (
  -- Enten eller: de som valgte det færrest valgte, får poengene når dagen er over (likt: halvparten til alle).
  select p.user_id,doors.day,public.luke_score_setting(doors.d->'either'->>'maxScore',100) mx,e.value->>'choice' choice,
    (select count(*) from public.luke_entries o join people q on q.user_id=o.user_id where o.calendar_id=p_calendar_id and o.day=doors.day and o.block='either' and o.value->>'choice'='a') n_a,
    (select count(*) from public.luke_entries o join people q on q.user_id=o.user_id where o.calendar_id=p_calendar_id and o.day=doors.day and o.block='either' and o.value->>'choice'='b') n_b,
    now()>=make_timestamptz(((select doc from cal)->>'year')::integer,12,doors.day,0,0,0,'Europe/Oslo')+interval '1 day' day_over
  from doors cross join people p
  left join public.luke_entries e on e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=doors.day and e.block='either'
  where jsonb_typeof(doors.d->'either')='object'
), either_counted as (
  -- Avgjort når alle har valgt, ellers når dagen er over.
  select r.*,r.day_over or r.n_a+r.n_b>=(select n from members) ended from either_rows r
), either_scored as (
  select r.user_id,r.day,'either'::text block,r.mx,0 mn,r.choice is not null or r.ended done,0::numeric share,0::numeric fail,null::numeric secs,
    case when not r.ended or r.choice is null then 0
      when r.n_a=r.n_b then round(r.mx/2.0)::integer
      when (r.choice='a' and r.n_a<r.n_b) or (r.choice='b' and r.n_b<r.n_a) then r.mx
      else 0 end fixed,
    false timed,120::numeric lim,null::numeric tsecs,not r.ended hold
  from either_counted r
), raw as (
  select * from quiz_scored union all select * from entry_scored union all select * from steal_scored union all select * from either_scored
), pace as (
  -- Brukte de ferdige mye kortere tid enn fristen, regnes farten som om fristen var
  -- 1,5 × den tregeste tiden (bare når minst to er ferdige).
  select r.day,r.block,count(*) n_done,max(r.tsecs) slowest from raw r where r.done and r.timed group by r.day,r.block
), scored as (
  select r.*,case when r.share=0 then 0::numeric when not r.timed then r.share
    else r.share*(0.2+0.8*public.luke_speed_share(least(r.tsecs,x.eff),x.eff)) end perf
  from raw r cross join lateral (select case when p.n_done>=2 then least(r.lim,greatest(1,1.5*p.slowest)) else r.lim end eff
    from (select 1) one left join pace p on p.day=r.day and p.block=r.block) x
), finished as (
  select s.user_id,s.day,s.block,
    count(*) over(partition by s.day,s.block) n_done,
    rank() over(partition by s.day,s.block order by round(s.perf,4))-1 lower,
    count(*) over(partition by s.day,s.block,round(s.perf,4)) same
  from scored s where s.done
), base as (
select s.user_id,s.day,s.block,
  case when not s.done then 0
    when s.fixed is not null then s.fixed
    when s.perf>0 then round(s.mx*case when f.n_done<=1 then s.perf
      else greatest(least(s.perf,0.2),least(1,s.perf*(1+0.1*(2*(f.lower+0.5*(f.same-1))/(f.n_done-1)-1)))) end-s.mn*s.fail)::integer
    else round(-s.mn*s.fail)::integer end points,
  s.done,
  s.done and s.fixed is null and s.perf=0 failed,
  round(s.secs,3) seconds,
  -- Ingenting er foreløpig når dagen er over.
  now()<make_timestamptz(((select doc from cal)->>'year')::integer,12,s.day,0,0,0,'Europe/Oslo')+interval '1 day' and
  s.hold or (select n from members)>1 and now()<make_timestamptz(((select doc from cal)->>'year')::integer,12,s.day,0,0,0,'Europe/Oslo')+interval '1 day' and coalesce(f.n_done,(select count(*) from finished x where x.day=s.day and x.block=s.block))<(select n from members) provisional
from scored s left join finished f on f.user_id=s.user_id and f.day=s.day and f.block=s.block
), team_doors as (
  -- Lagkamp: lagene trekkes på nytt hver dag; laget med flest poeng til sammen når dagen er over, får premien.
  select doors.day,case when doors.d->'teams'->>'count'='4' then 4 else 2 end k,doors.d->'teams'->'prizes' prizes,
    -- Premien deles ut når alle er ferdige med dagens konkurranser, ellers når dagen er over.
    now()>=make_timestamptz(((select doc from cal)->>'year')::integer,12,doors.day,0,0,0,'Europe/Oslo')+interval '1 day'
      or (exists(select 1 from base b where b.day=doors.day) and not exists(select 1 from base b where b.day=doors.day and (not b.done or b.provisional))) ended
  from doors where jsonb_typeof(doors.d->'teams')='object'
), team_members as (
  select t.day,t.k,t.prizes,t.ended,p.user_id,
    ((row_number() over(partition by t.day order by md5(p_calendar_id||':'||t.day||':team:'||p.user_id)))-1)%t.k team
  from team_doors t cross join people p
), team_sums as (
  select m.day,m.team,count(distinct m.user_id) n,sum(coalesce(b.points,0)) points from team_members m left join base b on b.user_id=m.user_id and b.day=m.day group by m.day,m.team
), team_totals as (
  -- Lag med færre deltakere får en «medhjelper» med lagets snittpoeng, så ujevne lag blir rettferdige.
  select t.day,t.team,t.points+coalesce((max(t.n) over(partition by t.day)-t.n)*t.points/nullif(t.n,0),0) total from team_sums t
), team_places as (
  select t.day,t.team,(rank() over(partition by t.day order by round(t.total,4) desc)-1)::integer place from team_totals t
)
select * from base
union all
select m.user_id,m.day,'teams'::text,
  case when m.ended and m.prizes->>tp.place ~ '^[0-9]{1,3}$' then least(100,(m.prizes->>tp.place)::integer) else 0 end,
  m.ended,false,null::numeric,not m.ended
from team_members m join team_places tp on tp.day=m.day and tp.team=m.team
$$;

create or replace function public.start_luke_game(p_calendar_id text,p_day integer,p_block text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('memory','puzzle','reaction','whack','spot') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke spillet.'; end if;
  insert into public.luke_timed_starts(calendar_id,user_id,day,grp) values(p_calendar_id,uid,p_day,'game:'||p_block) on conflict do nothing;
  select started_at into started from public.luke_timed_starts where calendar_id=p_calendar_id and user_id=uid and day=p_day and grp='game:'||p_block;
  return jsonb_build_object('startedAt',started,'now',clock_timestamp(),'seconds',coalesce((d->p_block->>'timeLimit')::integer,120));
end $$;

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
    -- Avsenderen velger 2–10 bokser; verdiene fordeles jevnt fra 100 og ned (rundet til nærmeste 10).
    if p_value->>'box' !~ '^(10|20|30|40|50|60|70|80|90|100)$' or not exists(
      select 1 from generate_series(0,coalesce(case when d->'collect'->>'boxes' ~ '^([2-9]|10)$' then (d->'collect'->>'boxes')::integer end,10)-1) i
      cross join (select coalesce(case when d->'collect'->>'boxes' ~ '^([2-9]|10)$' then (d->'collect'->>'boxes')::integer end,10) n) k
      where round(100.0*(k.n-i)/k.n/10)*10=(p_value->>'box')::integer) then raise exception 'Velg en av boksene.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'collect',jsonb_build_object('box',(p_value->>'box')::integer))
      on conflict do nothing;
  elsif p_block='either' then
    if coalesce(p_value->>'choice','') not in ('a','b') then raise exception 'Velg et av alternativene.'; end if;
    if now()>=make_timestamptz((c->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day' then
      raise exception 'Dagen er over, så det er for sent å velge.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'either',jsonb_build_object('choice',p_value->>'choice'))
      on conflict do nothing;
  elsif p_block='steal' then
    if coalesce(p_value->>'choice','') not in ('share','steal') then raise exception 'Velg «Del» eller «Stjel».'; end if;
    if now()>=make_timestamptz((c->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day' then
      raise exception 'Dagen er over, så det er for sent å velge.' using errcode='42501'; end if;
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
    -- figurene kan ha vist seg (minst 2,5 s etter start; de kommer etter 3–5 s) og det ikke tok over et halvt minutt.
    ok:=coalesce((p_value->>'correct')::boolean,false) and ms between 100 and 10000 and elapsed>=2.5 and elapsed<=40;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'reaction',
      jsonb_build_object('ok',ok,'ms',case when ok then ms end,'reason',case when ok then null when coalesce((p_value->>'early')::boolean,false) then 'early' when elapsed>40 then 'late' else 'wrong' end),
      case when ok then ms/1000 end)
      on conflict do nothing;
  elsif p_block='whack' then
    time_limit:=case when d->'whack'->>'timeLimit' ~ '^[0-9]{1,4}$' then (d->'whack'->>'timeLimit')::integer else 45 end;
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:whack';
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    -- Resultatet sendes når spilletiden er ute (litt slingringsmonn for klokka på enheten).
    if extract(epoch from (clock_timestamp()-started))<time_limit-2 then raise exception 'Spillet er ikke ferdig ennå.'; end if;
    if coalesce(p_value->>'hits','') !~ '^[0-9]{1,2}$' or coalesce(p_value->>'elves','') !~ '^[0-9]{1,2}$'
      or (p_value->>'hits')::integer>50 or (p_value->>'elves')::integer>10 then raise exception 'Ugyldig resultat.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'whack',
      jsonb_build_object('hits',(p_value->>'hits')::integer,'elves',(p_value->>'elves')::integer))
      on conflict do nothing;
  elsif p_block='spot' then
    time_limit:=case when d->'spot'->>'timeLimit' ~ '^[0-9]{1,4}$' then (d->'spot'->>'timeLimit')::integer else 30 end;
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:spot';
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    elapsed:=round(extract(epoch from (clock_timestamp()-started))::numeric,3);
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block='spot')
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    -- Hvert feil trykk gir 3 sekunder ekstra.
    misses:=case when p_value->>'misses' ~ '^[0-9]{1,3}$' then least(50,(p_value->>'misses')::integer) else 0 end;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'spot',jsonb_build_object('misses',misses),least(elapsed+3*misses,time_limit))
      on conflict do nothing;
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

revoke all on function public.luke_guard_calendar_media(),public.luke_door_media(jsonb),public.luke_scores(text,integer),public.luke_masked_question(jsonb,text),
  public.start_luke_game(text,integer,text),public.submit_luke_entry(text,integer,text,jsonb) from public,anon,authenticated;
grant execute on function public.start_luke_game(text,integer,text),public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
