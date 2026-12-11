begin;
insert into auth.users(id,email,email_confirmed_at) select ('ac000000-0000-4000-8000-0000000000'||lpad(g::text,2,'0'))::uuid,'fm'||g||'@example.invalid',now() from generate_series(1,30) g;
insert into public.luke_calendars(id,owner_id,document) values('fm-test','ac000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('connect','stack','sleigh','higher','dice'),
    'connect',jsonb_build_object('size',6,'pairs',5,'timeLimit',60,'maxScore',100,'minusScore',10),'stack',jsonb_build_object('stacks',4,'timeLimit',60,'maxScore',100),
    'sleigh',jsonb_build_object('maxScore',100),'higher',jsonb_build_object('rounds',4,'maxScore',100),'dice',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id,joined_at) select 'fm-test',('ac000000-0000-4000-8000-0000000000'||lpad(g::text,2,'0'))::uuid,'2020-11-01' from generate_series(2,30) g;
set local role authenticated;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  -- Koble gavene og Gavestabling: spill på tid (start, så send inn; tiden måles som i memory).
  begin perform public.submit_luke_entry('fm-test',1,'connect','{}'); raise exception 'Unstarted connect accepted'; exception when insufficient_privilege then null; end;
  r:=public.start_luke_game('fm-test',1,'connect');
  assert (r->>'seconds')::integer=60,'Connect uses the time limit: '||r::text;
  perform public.submit_luke_entry('fm-test',1,'connect','{"clientSeconds":12.5}');
  perform public.start_luke_game('fm-test',1,'stack');
  perform public.submit_luke_entry('fm-test',1,'stack','{"clientSeconds":20}');
  -- Nissesleden: antall gaver, bare etter start, aldri flere enn rutene.
  begin perform public.submit_luke_entry('fm-test',1,'sleigh','{"count":5}'); raise exception 'Unstarted sleigh accepted'; exception when insufficient_privilege then null; end;
  perform public.start_luke_game('fm-test',1,'sleigh');
  begin perform public.submit_luke_entry('fm-test',1,'sleigh','{"count":500}'); raise exception 'Too many gifts accepted'; exception when raise_exception then assert sqlerrm='Ugyldig resultat.',sqlerrm; end;
  perform public.submit_luke_entry('fm-test',1,'sleigh','{"count":12}');
end $$;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000003',true);
do $$ begin
  perform public.start_luke_game('fm-test',1,'sleigh');
  perform public.submit_luke_entry('fm-test',1,'sleigh','{"count":6}');
end $$;
-- Høyere eller lavere: første runde klares alltid (begge gjetninger, mange spillere), kortene trekkes uten tilbakelegging.
do $$ declare r jsonb; i integer; first integer; begin
  for i in 4..30 loop
    perform set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-0000000000'||lpad(i::text,2,'0'),true);
    r:=public.play_luke_gamble('fm-test',1,'higher','start');
    first:=(r->'game'->>'ball')::integer;
    assert first between 0 and 51 and r->'game'->'cards'=jsonb_build_array(first),'Higher starts with one open card: '||r::text;
    r:=public.play_luke_gamble('fm-test',1,'higher','pick',100+(i%2));
    -- Første runde klares alltid når det går (ikke «lavere» på ess eller «høyere» på konge). Likt teller som feil.
    assert (r->'outcome'->>'win')::boolean=(case when i%2=1 then first%13<12 else first%13>0 end),'The first round of higher or lower is won when possible: '||r::text;
    assert (r->'outcome'->>'at')::integer<>first and jsonb_array_length(r->'game'->'cards')=2,'A new card is drawn: '||r::text;
    assert (r->'outcome'->>'win')::boolean=(case when i%2=1 then (r->'outcome'->>'at')::integer%13>first%13 else (r->'outcome'->>'at')::integer%13<first%13 end),'Equal counts as wrong: '||r::text;
    -- Sendt på nytt (svaret gikk tapt): samme utfall, ikke en ny runde.
    assert public.play_luke_gamble('fm-test',1,'higher','pick',100+(i%2))->'outcome'=r->'outcome','A repeated pick gives the same outcome';
  end loop;
end $$;
-- Stopp hos den første som klarte første runde (et ess med «lavere» kan ikke vinnes; ferdige spill endres ikke av stopp).
do $$ declare r jsonb; i integer; begin
  for i in 4..30 loop
    perform set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-0000000000'||lpad(i::text,2,'0'),true);
    r:=public.play_luke_gamble('fm-test',1,'higher','stop');
    -- Husk hvem som stoppet (den første kan ha tapt første runde med et ess eller en konge).
    if r->'game'->>'status'='stopped' then perform set_config('test.higher_user',lpad(i::text,2,'0'),false); exit; end if;
  end loop;
  assert r->'game'->>'status'='stopped' and (r->'state'->'entries'->'higher'->'value'->>'points')::integer=25,'Stopping after 1 of 4 rounds gives a quarter: '||r::text;
end $$;
-- Terningkast: valgene følger runden, terningen viser 1–6, og utfallet stemmer med valget.
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000005',true);
do $$ declare r jsonb; begin
  perform public.play_luke_gamble('fm-test',1,'dice','start');
  begin perform public.play_luke_gamble('fm-test',1,'dice','pick',100+0); raise exception 'Invalid dice pick accepted'; exception when raise_exception then assert sqlerrm='Velg hva terningen ikke skal lande på.',sqlerrm; end;
  r:=public.play_luke_gamble('fm-test',1,'dice','pick',100+3);
  -- Første kast klares alltid.
  assert (r->'outcome'->>'at')::integer between 1 and 6 and (r->'outcome'->>'at')::integer<>3 and (r->'outcome'->>'win')::boolean,'Dice: first roll always wins: '||r::text;
  r:=public.play_luke_gamble('fm-test',1,'dice','stop');
  assert (r->'state'->'entries'->'dice'->'value'->>'points')::integer=10,'Dice: one round gives 10 %: '||r::text;
end $$;
reset role;
do $$ declare s jsonb; begin
  select jsonb_object_agg(right(user_id::text,2)||':'||block,points) into s from public.luke_scores('fm-test',1);
  -- Som Tårn: under fire resultater er bunnen 0, så 6 av 12 gaver gir mellom 1/4 og maks.
  assert (s->>'02:sleigh')::integer=100 and (s->>'03:sleigh')::integer between 26 and 99,'Sleigh: relative to the best, as in the tower: '||s::text;
  assert (s->>'02:connect')::integer>50 and (s->>'02:stack')::integer>50,'Connect and stack are scored on time: '||s::text;
  assert (s->>(current_setting('test.higher_user')||':higher'))::integer=25,'Higher: points per round: '||s::text;
  assert (select count(*) from public.luke_door_media(jsonb_build_object('doors',jsonb_build_array(jsonb_build_object('day',1,'dice',jsonb_build_object('explanationImage','luke-media:x/1/door/a.jpg'))))))>=0,'Door media accepts the new games';
end $$;
-- Rekkefølgen med de nye konkurransene er gyldig.
update public.luke_calendars set document=jsonb_set(document,'{doors,0,contentOrder}','["dice","higher","sleigh","stack","connect"]') where id='fm-test';
rollback;
select 'Five more games: connect and stack on time, sleigh relative, higher or lower and dice drawn on the server' as result;
