-- Nytt poengsystem. Hver konkurranse (quiz-, tidsquiz- og setningsgåteblokk,
-- «Velg et tall», «Dagens utfordring», memory, puslespill) har maks poeng
-- (maxScore 0–100, standard 100) og minuspoeng ved feil/ikke fullført
-- (minusScore 0–100, standard 0). For quizblokker ligger innstillingene på
-- hvert spørsmål i blokken (samme verdi), ellers på door.<konkurranse>.
--
-- Poengene regnes ut når de leses (luke_scores), så de kan endre seg når
-- flere gjennomfører:
--   ytelse P (0–1): quiz = andel riktige; på tid = andel riktige ×
--   (0,2 + 0,8 × fart), der fart = (1+cos(π·(t/T)^1,3))/2. Den som fullfører
--   innen tiden får aldri under 20 %.
--   Er flere ferdige, blandes ytelsen med plasseringen blant dem:
--   0,65·P + 0,35·(0,2 + 0,8·r), r = 1 for best og 0 for dårligst.
--   Poeng = maks × blanding − minus × andel feil. Er man alene ferdig, er
--   det bare ytelsen som teller.
-- «Velg et tall» beholder andelsregelen (skalert til maks), «Dagens
-- utfordring» gir maks for 1. plass og ned mot 20 % for sist rangerte.
-- Spill/tidsquiz der tiden har gått ut uten fullføring regnes som ferdige
-- (med minuspoeng). Lagrede svar, innsendinger og nøkler er uendret.
begin;

create or replace function public.luke_question_key(p_day integer,p_index integer,q jsonb) returns text
language sql immutable set search_path='' as $$
  select p_day::text||'-'||p_index::text||'-'||md5((q-'points'-'penalty'-'partialCredit'-'explanationImage'-'exactOrder'-'explanationAudio'-'maxScore'-'minusScore')::text)
$$;

-- Skjult tidsquiz før start: viser frist og poeng, ikke innhold.
create or replace function public.luke_masked_question(q jsonb,k text) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_build_object('type','text','title',case when q->>'sentence'='true' then 'Setningsgåte' else 'Tidsquiz' end,
    'options','[]'::jsonb,'answerIndex',0,'acceptedAnswers','[]'::jsonb,
    'explanation','','masked',true,'timeLimit',q->'timeLimit','timedGroup',coalesce(q->>'timedGroup','quiz'),
    'remote',jsonb_build_object('key',k,'multiple',false))||
    case when q->>'sentence'='true' then jsonb_build_object('sentence',true) else '{}'::jsonb end||
    case when q->>'maxScore' ~ '^[0-9]{1,3}$' then jsonb_build_object('maxScore',q->'maxScore') else '{}'::jsonb end||
    case when q->>'minusScore' ~ '^[0-9]{1,3}$' then jsonb_build_object('minusScore',q->'minusScore') else '{}'::jsonb end
$$;

create or replace function public.luke_score_setting(v text,fallback integer) returns integer
language sql immutable set search_path='' as $$
  select case when v ~ '^[0-9]{1,3}$' and v::integer<=100 then v::integer else fallback end
$$;

-- Fart (0–1): 1 ved 0 sekunder, 0 ved fristen.
create or replace function public.luke_speed_share(p_seconds numeric,p_limit numeric) returns numeric
language sql immutable set search_path='' as $$
  select ((1+cos(pi()*power(least(1::float8,greatest(0::float8,coalesce(p_seconds,p_limit)::float8/nullif(p_limit,0)::float8)),1.3::float8)))/2)::numeric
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
    case when r.correct=0 then 0::numeric when r.lim is null then r.correct::numeric/r.n
      else r.correct::numeric/r.n*(0.2+0.8*public.luke_speed_share(case when r.answered>=r.n then least(r.secs,r.lim) else r.lim end,r.lim)) end perf,
    (r.n-r.correct)::numeric/r.n fail,
    case when r.lim is not null and r.answered>=r.n then least(r.secs,r.lim) end secs,
    null::integer fixed
  from quiz_rows r
), entry_blocks as (
  select doors.day,b.block,doors.d->b.block cfg from doors cross join unnest(array['number','challenge','memory','puzzle']) b(block)
  where jsonb_typeof(doors.d->b.block)='object' and (b.block<>'puzzle' or coalesce(doors.d->'puzzle'->>'image','')<>'')
), entry_rows as (
  select p.user_id,b.day,b.block,b.cfg,e.value,e.seconds esecs,e.rank,e.user_id is not null sent,
    public.luke_score_setting(b.cfg->>'maxScore',100) mx,public.luke_score_setting(b.cfg->>'minusScore',0) mn,
    case when b.cfg->>'timeLimit' ~ '^[0-9]{1,4}$' then (b.cfg->>'timeLimit')::numeric else 120 end lim,
    (select s.started_at from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=p.user_id and s.day=b.day and s.grp='game:'||b.block) started,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='number') num_total,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='number' and o.value->'number'=e.value->'number') num_same,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank is not null) ranked,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank>e.rank) ranked_below,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank=e.rank) ranked_same
  from entry_blocks b cross join people p
  left join public.luke_entries e on e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=b.day and e.block=b.block
), entry_scored as (
  select r.user_id,r.day,r.block,r.mx,r.mn,
    case when r.block in ('memory','puzzle') then r.sent or (r.started is not null and now()>r.started+make_interval(secs=>(r.lim+5)::float8)) else r.sent end done,
    case when r.block in ('memory','puzzle') and r.sent then 0.2+0.8*public.luke_speed_share(r.esecs,r.lim) else 0::numeric end perf,
    case when r.block in ('memory','puzzle') and not r.sent then 1::numeric else 0::numeric end fail,
    case when r.block in ('memory','puzzle') then least(r.esecs,r.lim) end secs,
    case r.block
      when 'number' then case when not r.sent or r.num_same=0 or r.num_total=0 then 0
        when r.num_same=r.num_total then round(r.mx*(100.0/r.num_same)/100)::integer
        else round(r.mx*(100-r.num_same*100.0/r.num_total)/100)::integer end
      when 'challenge' then case when not r.sent or r.rank is null then 0 when r.ranked<=1 then r.mx
        else round(r.mx*(0.2+0.8*(r.ranked_below+0.5*(r.ranked_same-1))/(r.ranked-1)))::integer end
    end fixed
  from entry_rows r
), scored as (
  select * from quiz_scored union all select * from entry_scored
), finished as (
  select s.user_id,s.day,s.block,
    count(*) over(partition by s.day,s.block) n_done,
    rank() over(partition by s.day,s.block order by round(s.perf,4))-1 lower,
    count(*) over(partition by s.day,s.block,round(s.perf,4)) same
  from scored s where s.done
)
select s.user_id,s.day,s.block,
  case when not s.done then 0
    when s.fixed is not null then s.fixed
    when s.perf>0 then round(s.mx*case when f.n_done<=1 then s.perf
      else 0.65*s.perf+0.35*(0.2+0.8*(f.lower+0.5*(f.same-1))/(f.n_done-1)) end-s.mn*s.fail)::integer
    else round(-s.mn*s.fail)::integer end points,
  s.done,
  s.done and s.fixed is null and s.perf=0 failed,
  round(s.secs,3) seconds,
  (select n from members)>1 and coalesce(f.n_done,(select count(*) from finished x where x.day=s.day and x.block=s.block))<(select n from members) provisional
from scored s left join finished f on f.user_id=s.user_id and f.day=s.day and f.block=s.block
$$;

-- Egen status for en luke: innsendinger, tallfordeling, påbegynte spill og poeng for alle konkurranser i luka.
create or replace function public.luke_entry_state(p_calendar_id text,p_day integer,p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  with mine as (select * from public.luke_scores(p_calendar_id,p_day) s where s.user_id=p_user)
  select jsonb_build_object(
    'entries',coalesce((select jsonb_object_agg(e.block,jsonb_build_object('value',e.value,'seconds',e.seconds,'rank',e.rank,
      'points',coalesce((select m.points from mine m where m.block=e.block),0)))
      from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day),'{}'),
    'numbers',case when exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='number')
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'number' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='number' group by 1) t) else null end,
    'started',coalesce((select jsonb_object_agg(substr(s.grp,6),s.started_at) from public.luke_timed_starts s
      where s.calendar_id=p_calendar_id and s.user_id=p_user and s.day=p_day and s.grp like 'game:%'),'{}'),
    'scores',coalesce((select jsonb_object_agg(m.block,jsonb_build_object('points',m.points,'done',m.done,'failed',m.failed,'seconds',m.seconds,'provisional',m.provisional)) from mine m),'{}'),
    'now',clock_timestamp())
  from public.luke_calendars c where c.id=p_calendar_id
$$;

create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; m record;
  people jsonb:='[]'; days jsonb; total integer; answered integer; correct integer; unlocked integer; points numeric;
  lim integer; own boolean; opened jsonb; answers jsonb; streak integer; best_streak integer; item record;
  opened_at jsonb; open_delay numeric; today_has boolean:=false; today_done boolean;
  entries jsonb; all_scores jsonb; scores jsonb;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  lim:=public.luke_available_day((c.document->>'year')::integer);
  select coalesce(jsonb_agg(to_jsonb(s)),'[]') into all_scores from public.luke_scores(p_calendar_id) s;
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
      select (d->>'day')::integer as day,public.luke_question_key((d->>'day')::integer,n::integer-1,q) as key
      from jsonb_array_elements(c.document->'doors') d
      cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n)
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
      from jsonb_array_elements(scores) x where (x->>'day')::integer=lim;
    today_has:=today_has or exists(select 1 from jsonb_array_elements(scores) x where (x->>'day')::integer=lim);
    -- Morgenfugl: snitt minutter fra luka ble tilgjengelig (00:00 norsk tid) til første åpning.
    select round(avg(extract(epoch from (v::timestamptz - make_timestamptz((c.document->>'year')::integer,12,k::integer,0,0,0,'Europe/Oslo')))/60)::numeric,1)
      into open_delay from jsonb_each_text(opened_at) e(k,v) where k ~ '^([1-9]|1[0-9]|2[0-4])$';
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
      'name',m.name,'avatar',m.avatar,'streak',streak,'bestStreak',best_streak,'openDelay',open_delay,'todayDone',coalesce(today_done,false),
      'entries',entries,'scores',scores,'self',m.user_id=uid,'joinedAt',m.joined_at,'openedCount',jsonb_array_length(opened),
      'opened',case when own then opened else '[]'::jsonb end,
      'summary',jsonb_build_object('total',total,'answered',answered,'correct',correct,'points',points,'unlocked',unlocked,'days',days)) ||
      case when own then jsonb_build_object('email',m.email,'role',case when m.collaborator then 'collaborator' else 'recipient' end) else '{}'::jsonb end ||
      case when c.owner_id=uid then jsonb_build_object('answers',answers) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('owner',own,'available',lim,'todayCompetition',today_has,'participants',people);
end $$;

-- Forhåndsvisning: «Start på nytt» tømmer lagret prøvefremdrift (begge modusene).
create or replace function public.reset_luke_preview(p_calendar_id text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  if not exists(select 1 from public.luke_calendars where id=p_calendar_id and public.luke_can_edit(id)) then
    raise exception 'Bare eieren kan bruke denne forhåndsvisningen.' using errcode='42501'; end if;
  update public.luke_preview_progress set test_progress='{"opened":[],"answers":{}}',date_progress='{"opened":[],"answers":{}}',
    revision=revision+1,updated_at=now() where calendar_id=p_calendar_id and user_id=uid;
end $$;

revoke all on function public.luke_question_key(integer,integer,jsonb),public.luke_masked_question(jsonb,text),
  public.luke_score_setting(text,integer),public.luke_speed_share(numeric,numeric),public.luke_scores(text,integer),
  public.luke_entry_state(text,integer,uuid),public.get_luke_participants(text),public.reset_luke_preview(text) from public,anon,authenticated;
grant execute on function public.get_luke_participants(text),public.reset_luke_preview(text) to authenticated;
notify pgrst,'reload schema';
commit;
