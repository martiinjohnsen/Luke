-- Resultatene kommer så snart alt er avgjort, ikke først kl. 23:59:
--  Del eller stjel: når begge i paret har valgt (ellers når dagen er over, og da kan partneren byttes).
--  Enten eller: når alle har valgt.  Lagkamp: når alle er ferdige med dagens konkurranser.
-- Eksisterende data er uendret.
begin;
-- Del eller stjel: par for en dag. Rekkefølgen er tilfeldig (fast per kalender og dag); ved oddetall
-- får den siste også nr. 1 som partner. Svarte ikke partneren før dagen var over, brukes en annen
-- tilfeldig som svarte (samme valg teller for flere). Svarte ingen andre, regnes partneren som «Del».
-- «ended» betyr avgjort: når begge har valgt, eller når dagen er over.
create or replace function public.luke_steal_pairs(p_calendar_id text,p_day integer)
returns table(user_id uuid,partner uuid,final_partner uuid,choice text,other text,ended boolean)
language sql stable security definer set search_path='' as $$
with cal as (select c.document doc from public.luke_calendars c where c.id=p_calendar_id
), people as (
  select m.user_id from public.luke_members m where m.calendar_id=p_calendar_id
    and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
), ranked as (
  select p.user_id,row_number() over(order by md5(p_calendar_id||':'||p_day||':steal:'||p.user_id)) rn,count(*) over() n,
    (select e.value->>'choice' from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=p_day and e.block='steal') choice
  from people p
), paired as (
  select r.*,(select b.user_id from ranked b where b.rn=case when r.n<2 then 0 when r.rn%2=1 and r.rn<r.n then r.rn+1 when r.rn%2=0 then r.rn-1 else 1 end) partner
  from ranked r
), backup as (
  select a.user_id,(select o.user_id from ranked o where o.user_id<>a.user_id and o.choice is not null
    order by md5(p_calendar_id||':'||p_day||':'||a.user_id||':'||o.user_id) limit 1) other_id from ranked a
)
select a.user_id,a.partner,
  case when b.choice is not null then a.partner else k.other_id end,
  a.choice,
  coalesce(b.choice,(select o.choice from ranked o where o.user_id=k.other_id)),
  -- Avgjort så snart begge i paret har valgt, ellers når dagen er over (da kan partneren byttes).
  (a.choice is not null and b.choice is not null) or now()>=make_timestamptz(((select doc from cal)->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
from paired a left join ranked b on b.user_id=a.partner join backup k on k.user_id=a.user_id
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
  select doors.day,b.block,doors.d->b.block cfg from doors cross join unnest(array['number','challenge','memory','puzzle','collect','reaction']) b(block)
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
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank=e.rank) ranked_same,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='collect' and o.value->'box'=e.value->'box') box_same,
    (select s.started_at from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=p.user_id and s.day=b.day and s.grp='game:reaction') reaction_started
  from entry_blocks b cross join people p
  left join public.luke_entries e on e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=b.day and e.block=b.block
), entry_scored as (
  select r.user_id,r.day,r.block,r.mx,r.mn,
    case when r.block in ('memory','puzzle') then r.sent or (r.started is not null and now()>r.started+make_interval(secs=>(r.lim+5)::float8))
      when r.block='reaction' then r.sent or (r.reaction_started is not null and now()>r.reaction_started+interval '40 seconds') else r.sent end done,
    case when r.block in ('memory','puzzle') and r.sent then 1::numeric
      -- Reaksjonstid: 250 ms eller raskere gir full fart, 1,8 s eller tregere gir bunnen (0,2).
      when r.block='reaction' and r.sent and r.value->>'ok'='true' then 0.2+0.8*least(1,greatest(0,(1.8-(r.value->>'ms')::numeric/1000)/1.55))
      else 0::numeric end share,
    case when r.block in ('memory','puzzle','reaction') and not (r.sent and coalesce(r.value->>'ok','true')='true') then 1::numeric else 0::numeric end fail,
    case when r.block in ('memory','puzzle') then least(r.esecs,r.lim) end secs,
    case r.block
      when 'number' then case when not r.sent or r.num_same=0 or r.num_total=0 then 0
        when r.num_same=r.num_total then round(r.mx*(100.0/r.num_same)/100)::integer
        else round(r.mx*(100-r.num_same*100.0/r.num_total)/100)::integer end
      when 'challenge' then case when not r.sent or r.rank is null then 0 when r.ranked<=1 then r.mx
        else round(r.mx*(0.2+0.8*(r.ranked_below+0.5*(r.ranked_same-1))/(r.ranked-1)))::integer end
      -- Poengsamling: boksens verdi (skalert til maks) hvis ingen andre valgte samme boks, ellers 0.
      when 'collect' then case when not r.sent or r.box_same<>1 then 0 else round(r.mx*(r.value->>'box')::numeric/100)::integer end
    end fixed,
    r.block in ('memory','puzzle') timed,r.lim,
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
  s.hold or (select n from members)>1 and coalesce(f.n_done,(select count(*) from finished x where x.day=s.day and x.block=s.block))<(select n from members) provisional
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
), team_totals as (
  select m.day,m.team,sum(coalesce(b.points,0)) total from team_members m left join base b on b.user_id=m.user_id and b.day=m.day group by m.day,m.team
), team_places as (
  select t.day,t.team,(rank() over(partition by t.day order by t.total desc)-1)::integer place from team_totals t
)
select * from base
union all
select m.user_id,m.day,'teams'::text,
  case when m.ended and m.prizes->>tp.place ~ '^[0-9]{1,3}$' then least(100,(m.prizes->>tp.place)::integer) else 0 end,
  m.ended,false,null::numeric,not m.ended
from team_members m join team_places tp on tp.day=m.day and tp.team=m.team
$$;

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
    'boxes',case when exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='collect')
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'box' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='collect' group by 1) t) else null end,
    -- Enten eller: fordelingen vises når alle har valgt eller dagen er over (og bare for dem som har valgt).
    'either',case when (now()>=make_timestamptz((c.document->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
        or not exists(select 1 from public.luke_scores(p_calendar_id,p_day) s where s.block='either' and s.provisional))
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

-- Lagkamp for en dag: lagene (med samme deltaker-ID som ledertavla), poengene til hver deltaker den dagen og premiene.
create or replace function public.get_luke_teams(p_calendar_id text,p_day integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; d jsonb; k integer; own boolean;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c.document->>'year')::integer) then return null; end if;
  d:=public.luke_door_at(c.document,p_day);
  if jsonb_typeof(d->'teams')<>'object' then return null; end if;
  k:=case when d->'teams'->>'count'='4' then 4 else 2 end;
  return jsonb_build_object('count',k,'prizes',coalesce(d->'teams'->'prizes','[20,0]'::jsonb),
    'ended',not exists(select 1 from public.luke_scores(p_calendar_id,p_day) x where x.block='teams' and not x.done),
    'members',coalesce((select jsonb_agg(jsonb_build_object(
      'id',case when own then t.user_id::text else md5(p_calendar_id||':'||t.user_id::text) end,'team',t.team,
      'points',coalesce((select sum(x.points) from public.luke_scores(p_calendar_id,p_day) x where x.user_id=t.user_id and x.block<>'teams'),0)))
      from (select p.user_id,((row_number() over(order by md5(p_calendar_id||':'||p_day||':team:'||p.user_id)))-1)%k team
        from public.luke_members p where p.calendar_id=p_calendar_id
          and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=p.user_id)) t),'[]'::jsonb));
end $$;

revoke all on function public.luke_steal_pairs(text,integer),public.luke_scores(text,integer),public.luke_entry_state(text,integer,uuid),public.get_luke_teams(text,integer) from public,anon,authenticated;
grant execute on function public.get_luke_teams(text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
