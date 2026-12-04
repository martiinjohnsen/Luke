-- Prøv lykken (4. des.): runde 2 har også 8 kort med 1 rødt (7 av 8), deretter 3 av 4, 2 av 4, 1 av 4. Første runde gir fortsatt alltid gull.
begin;

create or replace function public.play_luke_gamble(p_calendar_id text,p_day integer,p_block text,p_action text,p_pick integer default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; g public.luke_gambles; mx integer; has boolean;
  ladder numeric[]:=array[0,10,25,45,70,100]; gold integer[]:=array[7,7,3,2,1]; cards integer[]:=array[8,8,4,4,4]; counts integer[]:=array[6,9,12,15,18];
  pos integer; req integer; slot integer; step jsonb; a integer; b integer; won boolean; outcome jsonb:=null; i integer;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('luck','shell') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke spillet.'; end if;
  if coalesce(p_action,'') not in ('state','start','stop','pick','shuffle') then raise exception 'Ugyldig valg.'; end if;
  mx:=public.luke_score_setting(d->p_block->>'maxScore',100);
  select * into g from public.luke_gambles where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block for update;
  has:=found;
  if p_action='start' and not has and not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block) then
    -- Koppelek: gullklumpens startplass bestemmes når runden er klar (vises før man spiller).
    insert into public.luke_gambles(calendar_id,user_id,day,block,ball) values(p_calendar_id,uid,p_day,p_block,case when p_block='shell' then floor(random()*3)::integer end) returning * into g;
    has:=true;
  elsif p_action in ('stop','pick','shuffle') then
    -- Nye klienter sender runden med valget (100 + runde·10 + kopp), så et valg som sendes på nytt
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
      update public.luke_gambles set status='stopped',swaps=null,ball=null,updated_at=clock_timestamp() where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    elsif p_block='luck' and p_action='pick' then
      -- Første runde gir alltid gull (rettferdig start); deretter tilfeldig: 6/8, 3/4, 2/4, 1/4.
      won:=g.rounds=0 or random()<gold[g.rounds+1]::numeric/cards[g.rounds+1];
      outcome:=jsonb_build_object('win',won);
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
        ball=case when won and rounds+1<5 then floor(random()*3)::integer end,updated_at=clock_timestamp()
        where calendar_id=p_calendar_id and user_id=uid and day=p_day and block=p_block returning * into g;
    else raise exception 'Ugyldig valg.';
    end if;
    if g.status<>'playing' then
      insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,p_block,
        jsonb_build_object('rounds',g.rounds,'outcome',g.status,'points',case when g.status='lost' then 0 else round(mx*ladder[g.rounds+1]/100)::integer end))
        on conflict do nothing;
    end if;
    end if;
  end if;
  return jsonb_build_object(
    'game',case when has then jsonb_build_object('round',g.rounds,'status',g.status,'ball',g.ball,'swaps',g.swaps) end,
    'outcome',outcome,
    'state',public.luke_entry_state(p_calendar_id,p_day,uid));
end $$;


revoke all on function public.play_luke_gamble(text,integer,text,text,integer) from public,anon,authenticated;
grant execute on function public.play_luke_gamble(text,integer,text,text,integer) to authenticated;
notify pgrst,'reload schema';
commit;
