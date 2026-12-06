-- Rettferdigere poeng når resultatet sammenlignes med de andres (6. des. 2026).
-- 1) Den dårligste får aldri 0: Henki fikk 0 poeng på 74 slag fordi han hadde færrest.
-- 2) Én som er veldig god skal ikke presse alle andre ned: før var poengene en rett linje fra den dårligste til den beste,
--    så med 50 (dårligst), 70–80 (de fleste) og 120 (best) fikk de fleste lite.
--
-- Tårn og slå nissen nå:
--  - den beste får maks, den dårligste 1/4 av maks (også ekstremt lave), 0 gaver/slag gir 0;
--  - de imellom plasseres etter hvor de ligger i forhold til det vanlige nivået den dagen: en S-kurve rundt medianen,
--    med spredningen målt på de midterste (kvartilavstand / 1,349, som et standardavvik for en normalfordeling).
--    Den som ligger på medianen, får omtrent midt mellom 1/4 og maks; de rett over vanlig nivå får mye, toppen bare litt mer.
--  - Under tre resultater (eller ingen spredning i midten): rett linje fra den dårligste til den beste.
-- Tidsspill (memory, puslespill, finn forskjellen) og reaksjonstid: bunnen er 1/4 (før 0,2).
-- Endres i gjeldende definisjon av luke_score_rows.
begin;

-- 0 for den dårligste, 1 for den beste, S-kurve rundt medianen imellom (logistisk tilnærming til normalfordelingen).
create or replace function public.luke_rel_curve(p_x numeric,p_low numeric,p_best numeric,p_med numeric,p_sd numeric) returns numeric
language sql immutable set search_path='' as $$
  select case
    when p_best is null or p_low is null or p_best<=p_low or p_x>=p_best then 1::numeric
    when p_x<=p_low then 0::numeric
    else coalesce(
      (c.x-c.lo)/nullif(c.hi-c.lo,0),
      (p_x-p_low)/(p_best-p_low)) end
  from (select
    case when p_sd>0 then 1/(1+exp(-1.702*least(20,greatest(-20,(p_x-p_med)/p_sd)))) end x,
    case when p_sd>0 then 1/(1+exp(-1.702*least(20,greatest(-20,(p_low-p_med)/p_sd)))) end lo,
    case when p_sd>0 then 1/(1+exp(-1.702*least(20,greatest(-20,(p_best-p_med)/p_sd)))) end hi) c
$$;
revoke all on function public.luke_rel_curve(numeric,numeric,numeric,numeric,numeric) from public,anon,authenticated;

do $$
declare def text := pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  pairs text[][] := array[
    -- Median og spredning (samme utvalg som det beste og bunnen).
    array[$a$ from v) q) end low
  from entry_blocks b cross join people p$a$,
          $a$ from v) q) end low,
    case when b.block in ('tower','punch') and e.user_id is not null then (with v as (select (o.value->>'count')::numeric c from public.luke_entries o where o.calendar_id=p_calendar_id and o.day=b.day and o.block=b.block
      and (o.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,b.day) or o.created_at<=e.created_at))
      select array[percentile_cont(0.5) within group(order by c)::numeric,
        case when count(*)>=3 then ((percentile_cont(0.75) within group(order by c))-(percentile_cont(0.25) within group(order by c)))::numeric/1.349 end]
      from v) end spread
  from entry_blocks b cross join people p$a$],
    array[$a$when 'tower' then case when not r.sent then 0 when r.best is null or r.best<=r.low then r.mx
        else round(r.mx*greatest(0,least(1,((r.value->>'count')::numeric-r.low)/(r.best-r.low))))::integer end$a$,
          $a$when 'tower' then case when not r.sent or (r.value->>'count')::numeric<=0 then 0 when r.best is null or r.best<=r.low then r.mx
        else round(r.mx*(0.25+0.75*public.luke_rel_curve((r.value->>'count')::numeric,r.low,r.best,r.spread[1],r.spread[2])))::integer end$a$],
    array[$a$when 'punch' then case when not r.sent then 0 when r.best is null or r.best<=r.low then r.mx
        else round(r.mx*greatest(0,least(1,((r.value->>'count')::numeric-r.low)/(r.best-r.low))))::integer end$a$,
          $a$when 'punch' then case when not r.sent or (r.value->>'count')::numeric<=0 then 0 when r.best is null or r.best<=r.low then r.mx
        else round(r.mx*(0.25+0.75*public.luke_rel_curve((r.value->>'count')::numeric,r.low,r.best,r.spread[1],r.spread[2])))::integer end$a$],
    array[$a$then 0.2+0.8*least(1,greatest(0,(0.75-(r.value->>'ms')::numeric/1000)/0.58))$a$,
          $a$then 0.25+0.75*least(1,greatest(0,(0.75-(r.value->>'ms')::numeric/1000)/0.58))$a$],
    array[$a$else r.share*(0.2+0.8*public.luke_speed_share(least(r.tsecs,x.eff),x.eff)) end perf$a$,
          $a$else r.share*(0.25+0.75*public.luke_speed_share(least(r.tsecs,x.eff),x.eff)) end perf$a$],
    array[$a$case when s.block like 'quiz%' then 0.5*s.share else 0.2 end$a$,
          $a$case when s.block like 'quiz%' then 0.5*s.share else 0.25 end$a$]];
  i integer;
begin
  for i in 1..array_length(pairs,1) loop
    if position(pairs[i][1] in def)=0 then raise exception 'luke_score_rows har endret seg (del %); oppdater migreringen.', i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;
end $$;
revoke all on function public.luke_score_rows(text,integer) from public,anon,authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
