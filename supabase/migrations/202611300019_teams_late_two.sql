-- Lagkamp og sene svar, del 2 (30. november 2026):
--  * Den som svarer sent, måles mot dem som svarte i tide og alle som svarte før seg (f.eks. den som var én dag for sent),
--    i tall, poengsamling, enten eller, del eller stjel og plassering. Ingen andres poeng endres.
--  * Lagpremien går bare til dem som gjorde dagens konkurranser i tide; den som telte som lagets snitt, får den ikke.
begin;

alter table public.luke_answers add column if not exists created_at timestamptz not null default now();
alter table public.luke_calendars add column if not exists created_at timestamptz not null default now();

-- Fristen for å svare «i tide» på en dag: når dagen er over. Var dagen allerede over da kalenderen ble laget, er det ingen frist.
create or replace function public.luke_deadline(p_made timestamptz,p_year integer,p_day integer) returns timestamptz
language sql immutable set search_path='' as $$
  select case when p_made<make_timestamptz(p_year,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
    then make_timestamptz(p_year,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day' else 'infinity'::timestamptz end
$$;

create or replace function public.luke_steal_pairs(p_calendar_id text,p_day integer)
returns table(user_id uuid,partner uuid,final_partner uuid,choice text,other text,ended boolean)
language sql stable security definer set search_path='' as $$
with cal as (select c.document doc,c.created_at made from public.luke_calendars c where c.id=p_calendar_id
), people as (
  select m.user_id from public.luke_members m where m.calendar_id=p_calendar_id
    and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
), ranked as (
  select p.user_id,row_number() over(order by md5(p_calendar_id||':'||p_day||':steal:'||p.user_id)) rn,count(*) over() n,
    e.value->>'choice' any_choice,e.created_at at,
    -- Valg gjort før dagen var over teller for alle. Et sent valg møter partnerens valg (hvis partneren valgte før),
    -- ellers en tilfeldig deltaker som valgte før – uten å endre noe for dem.
    case when e.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,p_day) then e.value->>'choice' end choice
  from people p left join public.luke_entries e on e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=p_day and e.block='steal'
), paired as (
  select r.*,(select b.user_id from ranked b where b.rn=case when r.n<2 then 0 when r.rn%2=1 and r.rn<r.n then r.rn+1 when r.rn%2=0 then r.rn-1 else 1 end) partner
  from ranked r
), backup as (
  select a.user_id,(select o.user_id from ranked o where o.user_id<>a.user_id
      and (o.choice is not null or (a.choice is null and a.at is not null and o.at<a.at))
    order by md5(p_calendar_id||':'||p_day||':'||a.user_id||':'||o.user_id) limit 1) other_id from ranked a
), seen as (
  -- Partnerens valg slik denne deltakeren møter det: i tide-valg for alle, eller et tidligere valg for den som valgte sent.
  select a.*,case when b.choice is not null then b.choice when a.choice is null and a.at is not null and b.at<a.at then b.any_choice end partner_choice
  from paired a left join ranked b on b.user_id=a.partner
)
select a.user_id,a.partner,
  case when a.partner_choice is not null then a.partner else k.other_id end,
  a.any_choice,
  coalesce(a.partner_choice,(select coalesce(o.choice,o.any_choice) from ranked o where o.user_id=k.other_id)),
  now()>=make_timestamptz(((select doc from cal)->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
from seen a join backup k on k.user_id=a.user_id
$$;


create or replace function public.luke_score_rows(p_calendar_id text,p_day integer default null)
returns table(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean,counts boolean)
language sql stable security definer set search_path='' as $$
with cal as (
  select c.id,c.document doc,c.created_at made,public.luke_available_day((c.document->>'year')::integer) lim from public.luke_calendars c where c.id=p_calendar_id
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
    max(a.created_at) last_at,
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
    false hold,
    -- Deltatt: svart på alt eller tiden gikk ut. Sent: gjort etter at dagen var over.
    r.answered>=r.n or (r.lim is not null and r.started is not null and now()>r.started+make_interval(secs=>(r.lim+5)::float8)) acted,
    coalesce(r.last_at,r.started)>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,r.day) late,
    coalesce(r.last_at,r.started) at
  from quiz_rows r
), entry_blocks as (
  select doors.day,b.block,doors.d->b.block cfg from doors cross join unnest(array['number','challenge','memory','puzzle','collect','reaction','whack','spot','luck','shell']) b(block)
  where jsonb_typeof(doors.d->b.block)='object' and (b.block<>'puzzle' or coalesce(doors.d->'puzzle'->>'image','')<>'')
    and (b.block<>'spot' or coalesce(doors.d->'spot'->>'part','')<>'')
), entry_rows as (
  select p.user_id,b.day,b.block,b.cfg,e.value,e.seconds esecs,e.rank,e.user_id is not null sent,
    e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) entry_late,e.created_at entry_at,
    public.luke_score_setting(b.cfg->>'maxScore',100) mx,public.luke_score_setting(b.cfg->>'minusScore',0) mn,
    case when b.cfg->>'timeLimit' ~ '^[0-9]{1,4}$' then (b.cfg->>'timeLimit')::numeric when b.block='whack' then 30 else 120 end lim,
    (select s.started_at from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=p.user_id and s.day=b.day and s.grp='game:'||b.block) started,
    -- Sene svar endrer aldri andres poeng: de måles mot dem som svarte i tide og dem som svarte før dem, pluss seg selv.
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='number' and (o.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) or o.created_at<e.created_at))+case when e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) then 1 else 0 end num_total,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='number' and o.value->'number'=e.value->'number' and (o.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) or o.created_at<e.created_at))+case when e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) then 1 else 0 end num_same,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank is not null) ranked,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank>e.rank) ranked_below,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='challenge' and o.rank=e.rank) ranked_same,
    (select count(*) from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block='collect' and o.value->'box'=e.value->'box' and (o.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) or o.created_at<e.created_at))+case when e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) then 1 else 0 end box_same,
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
      when r.block='reaction' and r.sent and r.value->>'ok'='true' then 0.2+0.8*least(1,greatest(0,(0.75-(r.value->>'ms')::numeric/1000)/0.58))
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
      -- Treff nissen: andelen av nissene som ble truffet (64 nisser og 32 alver per 30 sekunder),
      -- minus minuspoengene (høyst 10) for hver alv.
      when 'whack' then case when not r.sent then 0 else round(r.mx*least(round(64*r.lim/30.0),(r.value->>'hits')::numeric)/round(64*r.lim/30.0)
        -least(10,r.mn)*least(round(32*r.lim/30.0),(r.value->>'elves')::numeric))::integer end
      -- Prøv lykken og koppelek: 10, 25, 45, 70, 100 % av maks etter 1–5 klarte runder (0 hvis alt ble tapt).
      when 'luck' then case when not r.sent or r.value->>'outcome'='lost' then 0
        else round(r.mx*(array[0,10,25,45,70,100])[least(5,greatest(0,(r.value->>'rounds')::integer))+1]/100)::integer end
      when 'shell' then case when not r.sent or r.value->>'outcome'='lost' then 0
        else round(r.mx*(array[0,10,25,45,70,100])[least(5,greatest(0,(r.value->>'rounds')::integer))+1]/100)::integer end
    end fixed,
    r.block in ('memory','puzzle','spot') timed,r.lim,
    case when r.sent then least(r.esecs,r.lim) else r.lim end tsecs,
    false hold,
    r.sent or (coalesce(r.started,r.reaction_started) is not null and now()>coalesce(r.started,r.reaction_started)+make_interval(secs=>(case when r.block='reaction' then 40 when r.block='whack' then r.lim+60 else r.lim+5 end)::float8)) acted,
    coalesce(r.entry_late,coalesce(r.started,r.reaction_started)>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,r.day),false) late,
    coalesce(r.entry_at,r.started,r.reaction_started) at
  from entry_rows r
), steal_scored as (
  -- Del eller stjel: poengene avgjøres når dagen er over (paret kan byttes om partneren ikke svarte).
  select s.user_id,doors.day,'steal'::text block,public.luke_score_setting(doors.d->'steal'->>'maxScore',100) mx,0 mn,
    s.choice is not null or s.ended done,0::numeric share,0::numeric fail,null::numeric secs,
    case when not s.ended or s.choice is null then 0
      when s.choice='share' and coalesce(s.other,'share')='share' then round(public.luke_score_setting(doors.d->'steal'->>'maxScore',100)/2.0)::integer
      when s.choice='steal' and coalesce(s.other,'share')='share' then public.luke_score_setting(doors.d->'steal'->>'maxScore',100)
      else 0 end fixed,
    false timed,120::numeric lim,null::numeric tsecs,not s.ended hold,
    s.choice is not null acted,
    exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block='steal' and e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day)) late,
    (select e.created_at from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block='steal') at
  from doors cross join lateral public.luke_steal_pairs(p_calendar_id,doors.day) s
  where jsonb_typeof(doors.d->'steal')='object'
), either_rows as (
  -- Enten eller: de som valgte det færrest valgte, får poengene når dagen er over (likt: halvparten til alle).
  select p.user_id,doors.day,public.luke_score_setting(doors.d->'either'->>'maxScore',100) mx,e.value->>'choice' choice,
    (select count(*) from public.luke_entries o join people q on q.user_id=o.user_id where o.calendar_id=p_calendar_id and o.day=doors.day and o.block='either' and o.value->>'choice'='a' and (o.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day) or o.created_at<e.created_at))
      +case when e.value->>'choice'='a' and e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day) then 1 else 0 end n_a,
    (select count(*) from public.luke_entries o join people q on q.user_id=o.user_id where o.calendar_id=p_calendar_id and o.day=doors.day and o.block='either' and o.value->>'choice'='b' and (o.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day) or o.created_at<e.created_at))
      +case when e.value->>'choice'='b' and e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day) then 1 else 0 end n_b,
    coalesce(e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day),false) late,e.created_at at,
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
    false timed,120::numeric lim,null::numeric tsecs,not r.ended hold,
    r.choice is not null acted,r.late,r.at
  from either_counted r
), raw as (
  select * from quiz_scored union all select * from entry_scored union all select * from steal_scored union all select * from either_scored
), pace as (
  -- Brukte de ferdige mye kortere tid enn fristen, regnes farten som om fristen var
  -- 1,5 × den tregeste tiden (bare når minst to er ferdige).
  select r.day,r.block,count(*) n_done,max(r.tsecs) slowest from raw r where r.done and r.timed and not r.late group by r.day,r.block
), scored as (
  select r.*,case when r.share=0 then 0::numeric when not r.timed then r.share
    -- Quiz og setnings-/ordgåte: de første sekundene (opptil 3, høyst 15 % av fristen) går med til å lese og svare.
    when r.block like 'quiz%' then r.share*(0.2+0.8*public.luke_speed_share(greatest(0,least(r.tsecs,x.eff)-least(3,0.15*x.eff)),x.eff-least(3,0.15*x.eff)))
    else r.share*(0.2+0.8*public.luke_speed_share(least(r.tsecs,x.eff),x.eff)) end perf
  from raw r cross join lateral (select case when p.n_done>=2 then least(r.lim,greatest(1,1.5*p.slowest)) else r.lim end eff
    from (select 1) one left join pace p on p.day=r.day and p.block=r.block) x
), finished as (
  select s.user_id,s.day,s.block,
    count(*) over(partition by s.day,s.block) n_done,
    rank() over(partition by s.day,s.block order by round(s.perf,4))-1 lower,
    count(*) over(partition by s.day,s.block,round(s.perf,4)) same
  from scored s where s.done and not s.late
  union all
  -- Sene: rangeres mot dem som var ferdige i tide og dem som ble ferdige før dem, uten å flytte på noen.
  select s.user_id,s.day,s.block,
    (select count(*) from scored o where o.day=s.day and o.block=s.block and o.done and (not o.late or o.at<s.at))+1,
    (select count(*) from scored o where o.day=s.day and o.block=s.block and o.done and (not o.late or o.at<s.at) and round(o.perf,4)<round(s.perf,4)),
    (select count(*) from scored o where o.day=s.day and o.block=s.block and o.done and (not o.late or o.at<s.at) and round(o.perf,4)=round(s.perf,4))+1
  from scored s where s.done and s.late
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
  s.hold or (select n from members)>1 and now()<make_timestamptz(((select doc from cal)->>'year')::integer,12,s.day,0,0,0,'Europe/Oslo')+interval '1 day' and coalesce(f.n_done,(select count(*) from finished x where x.day=s.day and x.block=s.block))<(select n from members) provisional,
  -- Teller for laget: deltatt i konkurransen før dagen var over.
  s.acted and not s.late counts
from scored s left join finished f on f.user_id=s.user_id and f.day=s.day and f.block=s.block
)
select * from base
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
), rows as (select * from public.luke_score_rows(p_calendar_id,p_day)
), base as (select * from rows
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
), member_days as (
  -- Har personen gjort alle dagens konkurranser før dagen var over? Ellers teller personen som lagets snitt (bare for laget).
  select b.user_id,b.day,bool_and(b.counts) complete,sum(b.points) points from rows b group by b.user_id,b.day
), team_sums as (
  select m.day,m.team,count(*) n,count(*) filter(where d.complete) n_done,coalesce(sum(d.points) filter(where d.complete),0) points
  from team_members m left join member_days d on d.user_id=m.user_id and d.day=m.day group by m.day,m.team
), team_totals as (
  -- Laget får snittet av dem som har gjort alt, ganget med det største laget: de som mangler (og medhjelpere ved ujevne lag) teller som snittet.
  select t.day,t.team,case when t.n_done>0 then t.points::numeric/t.n_done*max(t.n) over(partition by t.day) else 0 end total from team_sums t
), team_places as (
  select t.day,t.team,(rank() over(partition by t.day order by round(t.total,4) desc)-1)::integer place from team_totals t
)
select r.user_id,r.day,r.block,r.points,r.done,r.failed,r.seconds,r.provisional from rows r
union all
select m.user_id,m.day,'teams'::text,
  -- Premien går bare til dem som gjorde dagens konkurranser i tide (den som telte som snittet, får den ikke).
  case when m.ended and coalesce(md.complete,false) and m.prizes->>tp.place ~ '^[0-9]{1,3}$' then least(100,(m.prizes->>tp.place)::integer) else 0 end,
  m.ended,false,null::numeric,not m.ended
from team_members m join team_places tp on tp.day=m.day and tp.team=m.team
left join member_days md on md.user_id=m.user_id and md.day=m.day
$$;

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
    -- figurene kan ha vist seg (minst 2,5 s etter start; de kommer etter 3–5 s) og det ikke tok over et halvt minutt.
    ok:=coalesce((p_value->>'correct')::boolean,false) and ms between 100 and 10000 and elapsed>=2.5 and elapsed<=40;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,'reaction',
      jsonb_build_object('ok',ok,'ms',case when ok then ms end,'reason',case when ok then null when coalesce((p_value->>'early')::boolean,false) then 'early' when elapsed>40 then 'late' else 'wrong' end),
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
    elapsed:=round(extract(epoch from (clock_timestamp()-started))::numeric,3);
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
    elapsed:=round(extract(epoch from (clock_timestamp()-started))::numeric,3);
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block)
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,p_block,'{}',least(elapsed,time_limit))
      on conflict do nothing;
  end if;
  return public.luke_entry_state(p_calendar_id,p_day,uid);
end $$;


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
    'ended',now()>=make_timestamptz((c.document->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day',
    'members',coalesce((select jsonb_agg(jsonb_build_object(
      'id',case when own then t.user_id::text else md5(p_calendar_id||':'||t.user_id::text) end,'team',t.team,
      'points',coalesce(x.points,0),
      -- Har personen gjort alle dagens konkurranser før dagen var over? Ellers teller personen som lagets snitt.
      'done',coalesce(x.complete,false)))
      from (select p.user_id,((row_number() over(order by md5(p_calendar_id||':'||p_day||':team:'||p.user_id)))-1)%k team
        from public.luke_members p where p.calendar_id=p_calendar_id
          and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=p.user_id)) t
      left join (select r.user_id,sum(r.points) points,bool_and(r.counts) complete from public.luke_score_rows(p_calendar_id,p_day) r group by r.user_id) x
        on x.user_id=t.user_id),'[]'::jsonb));
end $$;


revoke all on function public.luke_deadline(timestamptz,integer,integer),public.luke_steal_pairs(text,integer),public.luke_score_rows(text,integer),public.luke_scores(text,integer),
  public.submit_luke_entry(text,integer,text,jsonb),public.get_luke_teams(text,integer) from public,anon,authenticated;
grant execute on function public.submit_luke_entry(text,integer,text,jsonb),public.get_luke_teams(text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
