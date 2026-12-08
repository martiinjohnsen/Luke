-- Fem nye konkurranser (9. des. 2026):
--  - Koble gavene (connect) og Gavestabling (stack): spill på tid som memory og puslespill (samme poeng, minus når tiden går ut).
--    Brettet lages på enheten fra et frø (kalender, luke), så alle får samme brett; tiden måles som i memory.
--  - Nissesleden (sleigh): antall gaver, poeng som i Tårn (den beste får maks, bunnen 1/4, S-kurve imellom).
--  - Høyere eller lavere (higher): kortene trekkes på tjeneren (uten tilbakelegging). Første runde klares alltid.
--    Avsenderen velger 3–20 runder; hver klarte runde gir like mye (maks / antall runder). Likt teller som riktig.
--  - Terningkast (dice): terningen kastes på tjeneren. Gjett hva den IKKE lander på: ett tall (runde 1–2), par (runde 3),
--    halvdel (runde 4–5). Poengtrappen som Prøv lykken (10, 25, 45, 70, 100 %).
-- Høyere eller lavere og Terningkast bruker luke_gambles (som Prøv lykken og Følg koppen).
-- Endres i gjeldende definisjoner (luke_score_rows, submit_luke_entry, start_luke_game, luke_door_media, luke_guard_calendar_media).
begin;

alter table public.luke_entries drop constraint if exists luke_entries_block_check;
alter table public.luke_entries add constraint luke_entries_block_check check(block in ('number','challenge','memory','puzzle','collect','reaction','steal','either','whack','spot','luck','shell','rps','tower','punch','ring','rhythm','bid','middle','connect','stack','sleigh','higher','dice'));
alter table public.luke_gambles drop constraint if exists luke_gambles_block_check;
alter table public.luke_gambles add constraint luke_gambles_block_check check(block in ('luck','shell','higher','dice'));
alter table public.luke_gambles drop constraint if exists luke_gambles_ball_check;
alter table public.luke_gambles add constraint luke_gambles_ball_check check(ball between 0 and 51);
alter table public.luke_gambles drop constraint if exists luke_gambles_rounds_check;
alter table public.luke_gambles add constraint luke_gambles_rounds_check check(rounds between 0 and 20);

-- Høyere eller lavere: antall runder (3–20, standard 10).
create or replace function public.luke_higher_rounds(p_cfg jsonb) returns integer
language sql immutable set search_path='' as $$
  select case when p_cfg->>'rounds' ~ '^([3-9]|1[0-9]|20)$' then (p_cfg->>'rounds')::integer else 10 end
$$;
revoke all on function public.luke_higher_rounds(jsonb) from public,anon,authenticated;

do $$
declare def text; pairs text[][]; i integer;
begin
  -- Rekkefølgen i luka: de nye konkurransene er gyldige.
  def:=pg_get_functiondef('public.luke_guard_calendar_media()'::regprocedure);
  if position('|rhythm|bid|middle|effect)$' in def)=0 then raise exception 'luke_guard_calendar_media har endret seg; oppdater migreringen.'; end if;
  execute replace(def,'|rhythm|bid|middle|effect)$','|rhythm|bid|middle|connect|stack|sleigh|higher|dice|effect)$');

  -- Kommentarbilder og -lyd på de nye konkurransene hører til luka.
  def:=pg_get_functiondef('public.luke_door_media(jsonb)'::regprocedure);
  if position($a$'rhythm','bid','middle']) b cross join$a$ in def)=0 then raise exception 'luke_door_media har endret seg; oppdater migreringen.'; end if;
  execute replace(def,$a$'rhythm','bid','middle']) b cross join$a$,$a$'rhythm','bid','middle','connect','stack','sleigh','higher','dice']) b cross join$a$);

  def:=pg_get_functiondef('public.start_luke_game(text,integer,text)'::regprocedure);
  if position($a$'tower','punch','ring','rhythm') or jsonb_typeof$a$ in def)=0 then raise exception 'start_luke_game har endret seg; oppdater migreringen.'; end if;
  execute replace(def,$a$'tower','punch','ring','rhythm') or jsonb_typeof$a$,$a$'tower','punch','ring','rhythm','connect','stack','sleigh') or jsonb_typeof$a$);

  def:=pg_get_functiondef('public.submit_luke_entry(text,integer,text,jsonb)'::regprocedure);
  pairs:=array[
    array[$a$'rhythm','bid','middle') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'$a$,
          $a$'rhythm','bid','middle','connect','stack','sleigh') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'$a$],
    array[$a$  elsif p_block='tower' then$a$,
          $a$  elsif p_block='sleigh' then
    -- Nissesleden: antall gaver (høyst alle rutene på brettet, 13 × 13 minus sleden).
    if not exists(select 1 from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:sleigh') then
      raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    if coalesce(p_value->>'count','') !~ '^[0-9]{1,4}$' or (p_value->>'count')::integer>168 then raise exception 'Ugyldig resultat.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'sleigh',jsonb_build_object('count',(p_value->>'count')::integer))
      on conflict do nothing;
  elsif p_block='tower' then$a$]];
  for i in 1..array_length(pairs,1) loop
    if position(pairs[i][1] in def)=0 then raise exception 'submit_luke_entry har endret seg (del %); oppdater migreringen.', i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;

  def:=pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  pairs:=array[
    array[$a$'tower','punch','ring','rhythm']) b(block)$a$,$a$'tower','punch','ring','rhythm','connect','stack','sleigh','higher','dice']) b(block)$a$],
    array[$a$('memory','puzzle','spot')$a$,$a$('memory','puzzle','spot','connect','stack')$a$],
    array[$a$('memory','puzzle','reaction','spot')$a$,$a$('memory','puzzle','reaction','spot','connect','stack')$a$],
    array[$a$b.block in ('tower','punch')$a$,$a$b.block in ('tower','punch','sleigh')$a$],
    array[$a$      when 'shell' then case when not r.sent or r.value->>'outcome'='lost' then 0$a$,
          $a$      -- Nissesleden: som Tårn (den beste får maks, bunnen 1/4, S-kurve imellom; 0 gaver gir 0).
      when 'sleigh' then case when not r.sent or (r.value->>'count')::numeric<=0 then 0 when r.best is null or r.best<=r.low then r.mx
        else round(r.mx*(0.25+0.75*public.luke_rel_curve((r.value->>'count')::numeric,r.low,r.best,r.spread[1],r.spread[2])))::integer end
      -- Terningkast: samme trapp som Prøv lykken.
      when 'dice' then case when not r.sent or r.value->>'outcome'='lost' then 0
        else round(r.mx*(array[0,10,25,45,70,100])[least(5,greatest(0,(r.value->>'rounds')::integer))+1]/100)::integer end
      -- Høyere eller lavere: like mye per klarte runde (avsenderens antall runder, 3–20, standard 10).
      when 'higher' then case when not r.sent or r.value->>'outcome'='lost' then 0
        else round(r.mx*least(public.luke_higher_rounds(r.cfg),greatest(0,(r.value->>'rounds')::integer))::numeric/public.luke_higher_rounds(r.cfg))::integer end
      when 'shell' then case when not r.sent or r.value->>'outcome'='lost' then 0$a$]];
  for i in 1..array_length(pairs,1) loop
    if position(pairs[i][1] in def)=0 then raise exception 'luke_score_rows har endret seg (del %); oppdater migreringen.', i; end if;
    def:=replace(def,pairs[i][1],pairs[i][2]);
  end loop;
  execute def;
end $$;

create or replace function public.play_luke_gamble(p_calendar_id text,p_day integer,p_block text,p_action text,p_pick integer default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; g public.luke_gambles; mx integer; has boolean; total integer;
  ladder numeric[]:=array[0,10,25,45,70,100]; gold integer[]:=array[7,7,3,2,1]; cards integer[]:=array[8,8,4,4,4]; counts integer[]:=array[6,9,12,15,18];
  pos integer; req integer; slot integer; step jsonb; a integer; b integer; won boolean; outcome jsonb:=null; i integer; card integer; roll integer;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('luck','shell','higher','dice') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke spillet.'; end if;
  if coalesce(p_action,'') not in ('state','start','stop','pick','shuffle') then raise exception 'Ugyldig valg.'; end if;
  mx:=public.luke_score_setting(d->p_block->>'maxScore',100);
  total:=case when p_block='higher' then public.luke_higher_rounds(d->'higher') else 5 end;
  select * into g from public.luke_gambles where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block for update;
  has:=found;
  if p_action='start' and not has and not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block) then
    -- Koppelek: gullklumpens startplass bestemmes når runden er klar (vises før man spiller).
    -- Høyere eller lavere: det første kortet snus med en gang.
    card:=floor(random()*52)::integer;
    insert into public.luke_gambles(calendar_id,user_id,day,block,ball,swaps) values(p_calendar_id,uid,p_day,p_block,
      case when p_block='shell' then floor(random()*3)::integer when p_block='higher' then card end,
      case when p_block='higher' then jsonb_build_array(card) end) returning * into g;
    has:=true;
  elsif p_action in ('stop','pick','shuffle') then
    -- Nye klienter sender runden med valget (100 + runde·10 + valg), så et valg som sendes på nytt
    -- (svaret gikk tapt på nettet) gir samme utfall i stedet for å spille neste runde.
    req:=case when p_pick>=100 then (p_pick-100)/10 end;
    slot:=case when p_pick>=100 then (p_pick-100)%10 else p_pick end;
    if has and p_action='pick' and req is not null and g.last_outcome is not null and (g.last_outcome->>'round')::integer=req
      and (g.rounds>req or g.status<>'playing') then
      outcome:=g.last_outcome-'round';
    elsif has and p_action='stop' and g.status<>'playing' then
      null; -- Allerede avsluttet (f.eks. «Stikk av» sendt to ganger): vis tilstanden.
    elsif not has or g.status<>'playing' then raise exception 'Spillet er ferdig.';
    elsif p_action='pick' and req is not null and req<>g.rounds then raise exception 'Spillet er oppdatert. Åpne luka på nytt.';
    else
    if p_action='stop' then
      update public.luke_gambles set status='stopped',swaps=case when p_block='higher' then swaps end,ball=case when p_block='higher' then ball end,updated_at=clock_timestamp()
        where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    elsif p_block='luck' and p_action='pick' then
      -- Første runde gir alltid gull (rettferdig start); deretter tilfeldig: 7/8, 3/4, 2/4, 1/4.
      won:=g.rounds=0 or random()<gold[g.rounds+1]::numeric/cards[g.rounds+1];
      outcome:=jsonb_build_object('win',won);
      update public.luke_gambles set last_outcome=outcome||jsonb_build_object('round',g.rounds) where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block;
      update public.luke_gambles set rounds=rounds+case when won then 1 else 0 end,
        status=case when not won then 'lost' when rounds+1>=5 then 'won' else 'playing' end,updated_at=clock_timestamp()
        where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    elsif p_block='higher' and p_action='pick' then
      -- slot 1 = høyere, 0 = lavere. Neste kort trekkes blant dem som ikke er trukket. Likt teller som riktig.
      -- Første runde klarer man alltid (kortet trekkes blant dem som gjør gjetningen riktig).
      if slot is null or slot not in (0,1) then raise exception 'Velg høyere eller lavere.'; end if;
      select x.card into card from generate_series(0,51) x(card)
        where not coalesce(g.swaps,'[]'::jsonb) @> to_jsonb(x.card)
          and (g.rounds>0 or (case when slot=1 then x.card%13>=g.ball%13 else x.card%13<=g.ball%13 end))
        order by random() limit 1;
      won:=case when slot=1 then card%13>=g.ball%13 else card%13<=g.ball%13 end;
      outcome:=jsonb_build_object('win',won,'at',card);
      update public.luke_gambles set last_outcome=outcome||jsonb_build_object('round',g.rounds) where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block;
      update public.luke_gambles set rounds=rounds+case when won then 1 else 0 end,
        status=case when not won then 'lost' when rounds+1>=total then 'won' else 'playing' end,
        ball=case when won then card end,swaps=coalesce(swaps,'[]'::jsonb)||to_jsonb(card),updated_at=clock_timestamp()
        where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    elsif p_block='dice' and p_action='pick' then
      -- Gjett hva terningen IKKE lander på: runde 1–2 ett tall (1–6), runde 3 et par (0: 1–2, 1: 3–4, 2: 5–6), runde 4–5 en halvdel (0: 1–3, 1: 4–6).
      if slot is null or (g.rounds<2 and slot not between 1 and 6) or (g.rounds=2 and slot not between 0 and 2) or (g.rounds>2 and slot not between 0 and 1) then
        raise exception 'Velg hva terningen ikke skal lande på.'; end if;
      roll:=1+floor(random()*6)::integer;
      won:=not case when g.rounds<2 then roll=slot when g.rounds=2 then roll in (slot*2+1,slot*2+2) else (slot=0 and roll<=3) or (slot=1 and roll>=4) end;
      outcome:=jsonb_build_object('win',won,'at',roll);
      update public.luke_gambles set last_outcome=outcome||jsonb_build_object('round',g.rounds) where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block;
      update public.luke_gambles set rounds=rounds+case when won then 1 else 0 end,
        status=case when not won then 'lost' when rounds+1>=5 then 'won' else 'playing' end,updated_at=clock_timestamp()
        where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    elsif p_block='shell' and p_action='shuffle' then
      if g.swaps is null then
        step:='[]'::jsonb;
        for i in 1..counts[g.rounds+1] loop
          a:=floor(random()*3)::integer; b:=(a+1+floor(random()*2)::integer)%3;
          step:=step||jsonb_build_array(jsonb_build_array(a,b));
        end loop;
        update public.luke_gambles set ball=coalesce(ball,floor(random()*3)::integer),swaps=step,updated_at=clock_timestamp()
          where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
      end if;
    elsif p_block='shell' and p_action='pick' then
      if g.swaps is null or slot is null or slot not between 0 and 2 then raise exception 'Velg en av koppene.'; end if;
      pos:=g.ball;
      for step in select value from jsonb_array_elements(g.swaps) loop
        a:=(step->>0)::integer; b:=(step->>1)::integer;
        if pos=a then pos:=b; elsif pos=b then pos:=a; end if;
      end loop;
      won:=slot=pos;
      outcome:=jsonb_build_object('win',won,'at',pos);
      update public.luke_gambles set last_outcome=outcome||jsonb_build_object('round',g.rounds) where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block;
      update public.luke_gambles set rounds=rounds+case when won then 1 else 0 end,
        status=case when not won then 'lost' when rounds+1>=5 then 'won' else 'playing' end,swaps=null,
        ball=case when won and rounds+1<5 then pos end,updated_at=clock_timestamp()
        where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    else raise exception 'Ugyldig valg.';
    end if;
    if g.status<>'playing' then
      insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,p_block,
        jsonb_build_object('rounds',g.rounds,'outcome',g.status,'points',case when g.status='lost' then 0
          when p_block='higher' then round(mx*least(total,g.rounds)::numeric/total)::integer else round(mx*ladder[g.rounds+1]/100)::integer end))
        on conflict do nothing;
    end if;
    end if;
  end if;
  return jsonb_build_object(
    'game',case when has then jsonb_build_object('round',g.rounds,'status',g.status,'ball',g.ball,
      'swaps',case when p_block='shell' then g.swaps end,'cards',case when p_block='higher' then g.swaps end) end,
    'outcome',outcome,
    'state',public.luke_entry_state(p_calendar_id,p_day,uid));
end $$;

revoke all on function public.play_luke_gamble(text,integer,text,text,integer) from public,anon,authenticated;
grant execute on function public.play_luke_gamble(text,integer,text,text,integer) to authenticated;
revoke all on function public.luke_score_rows(text,integer) from public,anon,authenticated;
revoke all on function public.submit_luke_entry(text,integer,text,jsonb) from public,anon;
grant execute on function public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
revoke all on function public.start_luke_game(text,integer,text) from public,anon;
grant execute on function public.start_luke_game(text,integer,text) to authenticated;
delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
