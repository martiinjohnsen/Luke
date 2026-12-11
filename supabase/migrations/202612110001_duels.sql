-- Fire nye spill mot en annen deltaker (11. des. 2026), samme oppskrift som Stein, saks, papir (luke_duel_pairs):
--  - Snøballkrig (snowball): skjold og snøballer på et felt på 3 × 3, 4 × 4 eller 5 × 5 (4, 7 eller 12 av hver).
--    Trekket: «skjold;snøballer» (rutene, sortert). Poeng: maks × treff / antall snøballer.
--  - Kortduell (duel): 3–6 like kort hver i en rekkefølge (plassene til kortene, 0 = laveste). Høyere kort vinner stikket,
--    likt er tap for begge. Poeng: maks × stikk / antall kort.
--  - Nissens lager (store): en andel 0–100 %. Til sammen over 100: 0. Ellers maks × andel.
--  - Sledelasten (load): 3–5 forskjellige vekter 1–10 kg. Vekter begge valgte, teller ikke. Tyngst: maks, likt: halvparten.
-- Uten motstander: halve potten (Nissens lager: det man tok, høyst halvparten). Samme regler som src/lib/duels.ts.
-- Endres i gjeldende definisjoner (luke_score_rows, submit_luke_entry, luke_door_media, luke_guard_calendar_media).
-- Eksisterende data er uendret.
begin;

alter table public.luke_entries drop constraint if exists luke_entries_block_check;
alter table public.luke_entries add constraint luke_entries_block_check check(block in ('number','challenge','memory','puzzle','collect','reaction','steal','either','whack','spot','luck','shell','rps','tower','punch','ring','rhythm','bid','middle','connect','stack','sleigh','higher','dice','snowball','duel','store','load'));

create or replace function public.luke_snowball_size(p_cfg jsonb) returns integer
language sql immutable set search_path='' as $$
  select case when p_cfg->>'size' in ('3','4','5') then (p_cfg->>'size')::integer else 3 end
$$;
-- Antall brikker: skjold og snøballer (rett under halvparten av rutene), kort eller vekter.
create or replace function public.luke_duel_count(p_block text,p_cfg jsonb) returns integer
language sql immutable set search_path='' as $$
  select case p_block
    when 'snowball' then (public.luke_snowball_size(p_cfg)*public.luke_snowball_size(p_cfg)-1)/2
    when 'duel' then case when p_cfg->>'cards' in ('3','4','5','6') then (p_cfg->>'cards')::integer else 5 end
    when 'load' then case when p_cfg->>'weights' in ('3','4','5') then (p_cfg->>'weights')::integer else 4 end
    else 1 end
$$;

-- Trekket i fast form (sortert), eller null hvis det ikke er gyldig.
create or replace function public.luke_duel_move(p_block text,p_cfg jsonb,p_choice text) returns text
language plpgsql immutable set search_path='' as $$
declare k integer:=public.luke_duel_count(p_block,p_cfg); a integer[]; b integer[]; cells integer;
begin
  if p_choice is null or length(p_choice)>200 then return null; end if;
  if p_block='store' then
    return case when p_choice ~ '^([0-9]|[1-9][0-9]|100)$' then p_choice end;
  elsif p_block='snowball' then
    if p_choice !~ '^[0-9]{1,2}(\.[0-9]{1,2})*;[0-9]{1,2}(\.[0-9]{1,2})*$' then return null; end if;
    cells:=public.luke_snowball_size(p_cfg)*public.luke_snowball_size(p_cfg);
    a:=array(select distinct x::integer from unnest(string_to_array(split_part(p_choice,';',1),'.')) x order by 1);
    b:=array(select distinct x::integer from unnest(string_to_array(split_part(p_choice,';',2),'.')) x order by 1);
    if cardinality(a)<>k or cardinality(b)<>k or cardinality(string_to_array(split_part(p_choice,';',1),'.'))<>k
      or cardinality(string_to_array(split_part(p_choice,';',2),'.'))<>k or a[k]>=cells or b[k]>=cells then return null; end if;
    return array_to_string(a,'.')||';'||array_to_string(b,'.');
  elsif p_block='duel' then
    if p_choice !~ '^[0-9](\.[0-9])*$' then return null; end if;
    a:=string_to_array(p_choice,'.')::integer[];
    if cardinality(a)<>k or (select array_agg(x order by x) from unnest(a) x)<>(select array_agg(i order by i) from generate_series(0,k-1) i) then return null; end if;
    return array_to_string(a,'.');
  elsif p_block='load' then
    if p_choice !~ '^[0-9]{1,2}(\.[0-9]{1,2})*$' then return null; end if;
    a:=array(select distinct x::integer from unnest(string_to_array(p_choice,'.')) x order by 1);
    if cardinality(a)<>k or cardinality(string_to_array(p_choice,'.'))<>k or a[1]<1 or a[k]>10 then return null; end if;
    return array_to_string(a,'.');
  end if;
  return null;
end $$;

-- Poengene for et trekk mot motstanderens (null: ingen motstander).
create or replace function public.luke_duel_points(p_block text,p_max integer,p_mine text,p_other text) returns integer
language plpgsql immutable set search_path='' as $$
declare a integer[]; b integer[]; x integer; y integer; n integer;
begin
  if p_mine is null then return 0; end if;
  if p_other is null then
    if p_block='store' then return round(p_max*least(p_mine::integer,50)/100.0)::integer; end if;
    return round(p_max/2.0)::integer;
  end if;
  if p_block='snowball' then
    a:=string_to_array(split_part(p_mine,';',2),'.')::integer[];
    b:=string_to_array(split_part(p_other,';',1),'.')::integer[];
    n:=(select count(*) from unnest(a) v where not v=any(b));
    return round(p_max*n::numeric/greatest(1,cardinality(a)))::integer;
  elsif p_block='duel' then
    a:=string_to_array(p_mine,'.')::integer[];
    b:=string_to_array(p_other,'.')::integer[];
    n:=(select count(*) from generate_subscripts(a,1) i where b[i] is not null and a[i]>b[i]);
    return round(p_max*n::numeric/greatest(1,cardinality(a)))::integer;
  elsif p_block='store' then
    return case when p_mine::integer+p_other::integer>100 then 0 else round(p_max*p_mine::integer/100.0)::integer end;
  elsif p_block='load' then
    a:=string_to_array(p_mine,'.')::integer[];
    b:=string_to_array(p_other,'.')::integer[];
    x:=(select coalesce(sum(v),0) from unnest(a) v where not v=any(b));
    y:=(select coalesce(sum(v),0) from unnest(b) v where not v=any(a));
    return case when x>y then p_max when x=y then round(p_max/2.0)::integer else 0 end;
  end if;
  return 0;
end $$;
revoke all on function public.luke_snowball_size(jsonb),public.luke_duel_count(text,jsonb),public.luke_duel_move(text,jsonb,text),public.luke_duel_points(text,integer,text,text) from public,anon,authenticated;

-- Motstander og resultat for de nye spillene (som get_luke_rps).
create or replace function public.get_luke_duel(p_calendar_id text,p_day integer,p_block text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; s record; pts integer;
begin
  if p_block is null or p_block not in ('snowball','duel','store','load') then raise exception 'Fant ikke konkurransen.'; end if;
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  select * into s from public.luke_duel_pairs(p_calendar_id,p_day,p_block) x where x.user_id=uid;
  if s.user_id is null then return jsonb_build_object('partner',null,'choice',null,'ended',false); end if;
  select x.points into pts from public.luke_scores(p_calendar_id,p_day) x where x.user_id=uid and x.block=p_block;
  return jsonb_build_object('partner',case when s.partner is not null then public.luke_member_card(s.partner) end,'choice',s.choice,'ended',s.ended)
    || case when s.ended and s.choice is not null then jsonb_build_object('result',jsonb_build_object(
      'partner',case when s.final_partner is not null then public.luke_member_card(s.final_partner) end,
      'partnerChoice',s.other,'points',coalesce(pts,0))) else '{}'::jsonb end;
end $$;
revoke all on function public.get_luke_duel(text,integer,text) from public,anon;
grant execute on function public.get_luke_duel(text,integer,text) to authenticated;

do $$
declare def text; pairs text[][]; i integer;
begin
  def:=pg_get_functiondef('public.luke_guard_calendar_media()'::regprocedure);
  if position('|higher|dice|effect)$' in def)=0 then raise exception 'luke_guard_calendar_media har endret seg; oppdater migreringen.'; end if;
  execute replace(def,'|higher|dice|effect)$','|higher|dice|snowball|duel|store|load|effect)$');

  def:=pg_get_functiondef('public.luke_door_media(jsonb)'::regprocedure);
  if position($a$'higher','dice']) b cross join$a$ in def)=0 then raise exception 'luke_door_media har endret seg; oppdater migreringen.'; end if;
  execute replace(def,$a$'higher','dice']) b cross join$a$,$a$'higher','dice','snowball','duel','store','load']) b cross join$a$);

  def:=pg_get_functiondef('public.submit_luke_entry(text,integer,text,jsonb)'::regprocedure);
  pairs:=array[
    array[$a$'connect','stack','sleigh') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'$a$,
          $a$'connect','stack','sleigh','snowball','duel','store','load') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'$a$],
    array[$a$  elsif p_block='sleigh' then$a$,
          $a$  elsif p_block in ('snowball','duel','store','load') then
    -- Spill mot en annen deltaker: trekket lagres i fast form (som valget i Stein, saks, papir).
    if public.luke_duel_move(p_block,d->p_block,p_value->>'choice') is null then raise exception 'Ugyldig trekk.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value)
      values(p_calendar_id,uid,p_day,p_block,jsonb_build_object('choice',public.luke_duel_move(p_block,d->p_block,p_value->>'choice')))
      on conflict do nothing;
  elsif p_block='sleigh' then$a$]];
  for i in 1..array_length(pairs,1) loop
    if position(pairs[i][1] in def)=0 then raise exception 'submit_luke_entry har endret seg (del %); oppdater migreringen.', i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;

  def:=pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  pairs:=array[
    array[$a$), raw as (
  select * from quiz_scored union all select * from entry_scored union all select * from steal_scored union all select * from either_scored union all select * from rps_scored union all select * from bid_scored union all select * from middle_scored$a$,
          $a$), duels_scored as (
  -- Snøballkrig, Kortduell, Nissens lager og Sledelasten: som Stein, saks, papir (avgjort når begge har valgt eller dagen er over).
  select s.user_id,doors.day,b.block,public.luke_score_setting(doors.d->b.block->>'maxScore',100) mx,0 mn,
    s.choice is not null or s.ended done,0::numeric share,0::numeric fail,null::numeric secs,
    case when not s.ended or s.choice is null then 0
      else public.luke_duel_points(b.block,public.luke_score_setting(doors.d->b.block->>'maxScore',100),s.choice,s.other) end fixed,
    false timed,120::numeric lim,null::numeric tsecs,not s.ended hold,
    s.choice is not null acted,
    exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block=b.block and e.created_at>=public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,doors.day)) late,
    (select e.created_at from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=s.user_id and e.day=doors.day and e.block=b.block) at
  from doors cross join unnest(array['snowball','duel','store','load']) b(block)
    cross join lateral public.luke_duel_pairs(p_calendar_id,doors.day,b.block) s
  where jsonb_typeof(doors.d->b.block)='object'
), raw as (
  select * from quiz_scored union all select * from entry_scored union all select * from steal_scored union all select * from either_scored union all select * from rps_scored union all select * from bid_scored union all select * from middle_scored union all select * from duels_scored$a$]];
  for i in 1..array_length(pairs,1) loop
    if position(pairs[i][1] in def)=0 then raise exception 'luke_score_rows har endret seg (del %); oppdater migreringen.', i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;
end $$;

delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
