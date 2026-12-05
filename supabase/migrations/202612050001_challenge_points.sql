-- Dagens utfordring: avsenderen kan gi egne poeng (0 til maks) i stedet for, eller i tillegg til, plassering.
-- Plasseringen settes for hele lista på én gang (rekkefølgen i oversikten). Innsendinger avsenderen ikke har sett,
-- merkes som nye. Ny fordeling for plassering: 1. plass maks, sist 10 %, større sprang i toppen.
begin;

alter table public.luke_entries add column if not exists score numeric check(score is null or score between 0 and 100000);
alter table public.luke_entries add column if not exists owner_seen boolean not null default false;
-- Innsendinger som allerede er rangert, regnes som sett. Ny innsending eller endret innsending er ny igjen.
update public.luke_entries set owner_seen=true where block<>'challenge' or rank is not null;

create or replace function public.luke_entry_unseen() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.block='challenge' and (tg_op='INSERT' or new.value is distinct from old.value) then new.owner_seen:=false; end if;
  if new.block<>'challenge' then new.owner_seen:=true; end if;
  return new;
end $$;
drop trigger if exists luke_entry_unseen on public.luke_entries;
create trigger luke_entry_unseen before insert or update of value on public.luke_entries for each row execute function public.luke_entry_unseen();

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
  select p.user_id,b.day,b.block,b.cfg,e.value,e.seconds esecs,e.rank,e.score escore,e.user_id is not null sent,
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
      when r.block='reaction' then r.sent or (r.reaction_started is not null and now()>r.reaction_started+interval '40 seconds')
      -- Velg et tall og poengsamling stenges når dagen er over: den som ikke valgte, er ferdig med 0 poeng.
      when r.block in ('number','collect') then r.sent or now()>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,r.day) else r.sent end done,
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
      -- Utfordring: poengene avsenderen har gitt, ellers plasseringen (1. plass får maks, deretter synkende raskere
      -- i toppen enn i bunnen, sist får 10 %).
      when 'challenge' then case when not r.sent then 0
        when r.escore is not null then least(r.mx,greatest(0,round(r.escore)))::integer
        when r.rank is null then 0 when r.ranked<=1 then r.mx
        else round(r.mx*(0.1+0.9*power((r.ranked_below+0.5*(r.ranked_same-1))::numeric/(r.ranked-1),1.5)))::integer end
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
      when s.choice='share' and coalesce(s.other,'share') in ('share','guess') then round(public.luke_score_setting(doors.d->'steal'->>'maxScore',100)/2.0)::integer
      when s.choice='steal' and coalesce(s.other,'share')='share' then public.luke_score_setting(doors.d->'steal'->>'maxScore',100)
      -- Gjett stjel: riktig gjetning (motparten stjal) gir en tredjedel av potten, ellers ingenting.
      when s.choice='guess' and s.other='steal' then round(public.luke_score_setting(doors.d->'steal'->>'maxScore',100)/3.0)::integer
      else 0 end fixed,
    false timed,120::numeric lim,null::numeric tsecs,not s.ended hold,
    s.choice is not null acted,
    exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block='steal' and e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day)) late,
    (select e.created_at from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block='steal') at
  from doors cross join lateral public.luke_steal_pairs(p_calendar_id,doors.day) s
  where jsonb_typeof(doors.d->'steal')='object'
), rps_scored as (
  -- Stein, saks, papir: seier gir hele potten, uavgjort (eller ingen motstander) halvparten, tap 0.
  -- Avgjort så snart begge har valgt, ellers når dagen er over (da kan motstanderen byttes, som i del eller stjel).
  select s.user_id,doors.day,'rps'::text block,public.luke_score_setting(doors.d->'rps'->>'maxScore',100) mx,0 mn,
    s.choice is not null or s.ended done,0::numeric share,0::numeric fail,null::numeric secs,
    case when not s.ended or s.choice is null then 0
      when s.other is null or s.other=s.choice then round(public.luke_score_setting(doors.d->'rps'->>'maxScore',100)/2.0)::integer
      when (s.choice='rock' and s.other='scissors') or (s.choice='scissors' and s.other='paper') or (s.choice='paper' and s.other='rock')
        then public.luke_score_setting(doors.d->'rps'->>'maxScore',100)
      else 0 end fixed,
    false timed,120::numeric lim,null::numeric tsecs,not s.ended hold,
    s.choice is not null acted,
    exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block='rps' and e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day)) late,
    (select e.created_at from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block='rps') at
  from doors cross join lateral public.luke_duel_pairs(p_calendar_id,doors.day,'rps') s
  where jsonb_typeof(doors.d->'rps')='object'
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
  select * from quiz_scored union all select * from entry_scored union all select * from steal_scored union all select * from either_scored union all select * from rps_scored
), pace as (
  -- Brukte de ferdige mye kortere tid enn fristen, regnes farten som om fristen var
  -- 1,5 × den tregeste tiden (bare når minst to er ferdige). Bare de som klarte oppgaven teller (ikke tiden ute eller feil).
  select r.day,r.block,count(*) n_done,max(r.tsecs) slowest from raw r where r.done and r.timed and not r.late and r.share>0 group by r.day,r.block
), scored as (
  select r.*,case when r.share=0 then 0::numeric when not r.timed then r.share
    -- Quiz og setnings-/ordgåte: de første sekundene (opptil 3, høyst 15 % av fristen) går med til å lese og svare.
    when r.block like 'quiz%' then r.share*(0.5+0.5*greatest(0,1-greatest(0,least(r.tsecs,x.eff)-least(3,0.15*x.eff))/nullif(x.eff-least(3,0.15*x.eff),0)))
    else r.share*(0.2+0.8*public.luke_speed_share(least(r.tsecs,x.eff),x.eff)) end perf
  from raw r cross join lateral (select case when p.n_done>=2 then least(r.lim,greatest(1,case when r.block like 'quiz%' then 2 else 1.5 end*p.slowest)) else r.lim end eff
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
      else greatest(least(s.perf,case when s.block like 'quiz%' then 0.5*s.share else 0.2 end),least(1,s.perf*(1+0.1*(2*(f.lower+0.5*(f.same-1))/(f.n_done-1)-1)))) end-s.mn*s.fail)::integer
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
  -- «quiz»: setningsgåter er egne konkurranser og teller ikke som quizspørsmål (riktige svar og streak).
  select coalesce(jsonb_agg(jsonb_build_object('day',(d->>'day')::integer,'n',n,'key',public.luke_question_key((d->>'day')::integer,n::integer-1,q),
      'quiz',not coalesce(q->>'sentence','')='true') order by (d->>'day')::integer,n),'[]')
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
      select (x->>'day')::integer as day,x->>'key' as key,coalesce((x->>'quiz')::boolean,true) as quiz from jsonb_array_elements(qkeys) x
    ), per_day as (
      select q.day,count(*)::integer as total,count(a.question_key)::integer as answered,
        count(*) filter(where q.quiz and coalesce((a.result->>'correct')::boolean,false))::integer as correct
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
        'seconds',e.seconds,'rank',e.rank)||case when own or m.user_id=uid then jsonb_build_object('value',e.value) else '{}'::jsonb end
        ||case when own then jsonb_build_object('score',e.score,'seen',e.owner_seen,'at',e.updated_at) else '{}'::jsonb end order by e.day,e.block),'[]')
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
      where (k.x->>'day')::integer<=lim and coalesce((k.x->>'quiz')::boolean,true) order by k.o loop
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

-- Mottakeren ser om avsenderen har gitt poeng (uten plassering).
create or replace function public.luke_entry_state(p_calendar_id text,p_day integer,p_user uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  -- Poengene for dagen regnes ut én gang.
  with day_scores as materialized (select * from public.luke_scores(p_calendar_id,p_day)),
  mine as materialized (select * from day_scores s where s.user_id=p_user)
  select jsonb_build_object(
    'entries',coalesce((select jsonb_object_agg(e.block,jsonb_build_object('value',e.value,'seconds',e.seconds,'rank',e.rank,'scored',e.score is not null,
      'points',coalesce((select m.points from mine m where m.block=e.block),0)))
      from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day),'{}'),
    -- «Velg et tall» og «Poengsamling»: fordelingen vises når alle har valgt eller dagen er over.
    'numbers',case when (exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='number') or closed)
      and not exists(select 1 from mine m where m.block='number' and m.provisional)
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'number' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='number' group by 1) t) else null end,
    'boxes',case when (exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='collect') or closed)
      and not exists(select 1 from mine m where m.block='collect' and m.provisional)
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'box' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='collect' group by 1) t) else null end,
    -- Enten eller: fordelingen vises når alle har valgt eller dagen er over (og bare for dem som har valgt).
    'either',case when (now()>=make_timestamptz((c.document->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
        or not exists(select 1 from day_scores s where s.block='either' and s.provisional))
      and (exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=p_user and e.day=p_day and e.block='either') or closed)
      then (select coalesce(jsonb_object_agg(n,cnt),'{}') from (select e.value->>'choice' n,count(*) cnt from public.luke_entries e
        where e.calendar_id=p_calendar_id and e.day=p_day and e.block='either'
          and not exists(select 1 from public.luke_collaborators x where x.calendar_id=p_calendar_id and x.user_id=e.user_id) group by 1) t) else null end,
    'started',coalesce((select jsonb_object_agg(substr(s.grp,6),s.started_at) from public.luke_timed_starts s
      where s.calendar_id=p_calendar_id and s.user_id=p_user and s.day=p_day and s.grp like 'game:%'),'{}'),
    'scores',coalesce((select jsonb_object_agg(m.block,jsonb_build_object('points',m.points,'done',m.done,'failed',m.failed,'seconds',m.seconds,'provisional',m.provisional)) from mine m),'{}'),
    -- Dagen er over: velg et tall, poengsamling og enten eller kan ikke lenger velges.
    'closed',closed,
    'now',clock_timestamp())
  from public.luke_calendars c cross join lateral (select now()>=public.luke_deadline(c.created_at,(c.document->>'year')::integer,p_day) closed) k where c.id=p_calendar_id
$$;

-- Plassering for hele lista: brukerne i rekkefølge får plass 1, 2, 3 …; de som ikke er med, mister plassen.
create or replace function public.order_luke_entries(p_calendar_id text,p_day integer,p_users uuid[]) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform public.luke_require_user();
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan rangere.' using errcode='42501'; end if;
  if coalesce(cardinality(p_users),0)>500 then raise exception 'For mange innsendinger.'; end if;
  update public.luke_entries e set rank=case when x.pos is null then null else least(99,x.pos)::integer end
    from (select e2.user_id,(select o from unnest(p_users) with ordinality u(id,o) where u.id=e2.user_id limit 1) pos
      from public.luke_entries e2 where e2.calendar_id=p_calendar_id and e2.day=p_day and e2.block='challenge') x
    where e.calendar_id=p_calendar_id and e.day=p_day and e.block='challenge' and e.user_id=x.user_id and e.rank is distinct from x.pos;
  delete from public.luke_score_cache where calendar_id=p_calendar_id;
end $$;

-- Egne poeng (null = bruk plasseringen). Høyst maks for utfordringen.
create or replace function public.score_luke_entry(p_calendar_id text,p_day integer,p_user uuid,p_score numeric) returns void
language plpgsql security definer set search_path='' as $$
declare mx integer;
begin
  perform public.luke_require_user();
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan gi poeng.' using errcode='42501'; end if;
  select public.luke_score_setting(public.luke_door_at(c.document,p_day)->'challenge'->>'maxScore',100) into mx from public.luke_calendars c where c.id=p_calendar_id;
  if p_score is not null and (p_score<0 or p_score>coalesce(mx,100)) then raise exception 'Poengene må være mellom 0 og %.',coalesce(mx,100); end if;
  update public.luke_entries set score=p_score where calendar_id=p_calendar_id and day=p_day and block='challenge' and user_id=p_user;
  delete from public.luke_score_cache where calendar_id=p_calendar_id;
end $$;

-- Avsenderen har sett innsendingene.
create or replace function public.see_luke_entries(p_calendar_id text,p_day integer,p_users uuid[]) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform public.luke_require_user();
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Ingen tilgang.' using errcode='42501'; end if;
  update public.luke_entries set owner_seen=true where calendar_id=p_calendar_id and day=p_day and block='challenge' and user_id=any(p_users) and not owner_seen;
end $$;

-- Rangering av én innsending tømmer også mellomlageret, så poengene vises med en gang.
create or replace function public.rank_luke_entry(p_calendar_id text,p_day integer,p_user uuid,p_rank integer) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform public.luke_require_user();
  if not public.luke_can_edit(p_calendar_id) then raise exception 'Bare eieren kan rangere.' using errcode='42501'; end if;
  if p_rank is not null and p_rank not between 1 and 99 then raise exception 'Ugyldig plassering.'; end if;
  update public.luke_entries set rank=p_rank where calendar_id=p_calendar_id and day=p_day and block='challenge' and user_id=p_user;
  delete from public.luke_score_cache where calendar_id=p_calendar_id;
end $$;

revoke all on function public.order_luke_entries(text,integer,uuid[]),public.score_luke_entry(text,integer,uuid,numeric),public.see_luke_entries(text,integer,uuid[]),public.luke_entry_unseen() from public,anon,authenticated;
grant execute on function public.order_luke_entries(text,integer,uuid[]),public.score_luke_entry(text,integer,uuid,numeric),public.see_luke_entries(text,integer,uuid[]),public.rank_luke_entry(text,integer,uuid,integer),public.get_luke_participants(text) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
