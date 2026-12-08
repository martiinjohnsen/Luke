begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a9000000-0000-4000-8000-000000000001','gb-owner@example.invalid',now()),('a9000000-0000-4000-8000-000000000002','gb-a@example.invalid',now()),
 ('a9000000-0000-4000-8000-000000000003','gb-b@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('gb-test','a9000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('luck','shell'),
    'luck',jsonb_build_object('maxScore',60),'shell',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('gb-test','a9000000-0000-4000-8000-000000000002'),('gb-test','a9000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','a9000000-0000-4000-8000-000000000002',true);
do $$ declare ok boolean:=false; r jsonb; pos integer; step jsonb; n integer:=0; begin
  r:=public.play_luke_gamble('gb-test',1,'luck','state');
  assert r->'game'='null'::jsonb,'No game before start';
  begin perform public.play_luke_gamble('gb-test',1,'luck','pick'); exception when others then ok:=true; end;
  assert ok,'Cannot pick before start';
  r:=public.play_luke_gamble('gb-test',1,'luck','start');
  assert r->'game'->>'status'='playing' and (r->'game'->>'round')::integer=0,'Started at round 0';
  -- Stikk av med en gang: man starter på 0.
  r:=public.play_luke_gamble('gb-test',1,'luck','stop');
  assert r->'game'->>'status'='stopped','Stopped';
  assert (r->'state'->'scores'->'luck'->>'points')::integer=0,'Stopping at once gives 0, got '||(r->'state'->'scores'->'luck'->>'points');
  ok:=false; begin perform public.play_luke_gamble('gb-test',1,'luck','pick'); exception when others then ok:=true; end;
  assert ok,'Cannot play after stopping';
  r:=public.play_luke_gamble('gb-test',1,'luck','start');
  assert r->'game'->>'status'='stopped','Start again does not reset';
  -- Koppelek: følg gullklumpen og velg riktig hele veien → maks.
  r:=public.play_luke_gamble('gb-test',1,'shell','start');
  loop
    pos:=(r->'game'->>'ball')::integer;
    assert pos between 0 and 2,'Start place of the nugget is known before the round';
    r:=public.play_luke_gamble('gb-test',1,'shell','shuffle');
    assert (r->'game'->>'ball')::integer=pos,'Shuffle keeps the shown start place';
    assert jsonb_array_length(r->'game'->'swaps')=(array[6,9,12,15,18])[n+1],'Swaps grow each round';
    assert (public.play_luke_gamble('gb-test',1,'shell','shuffle')->'game'->'swaps')=r->'game'->'swaps','Shuffle again gives the same swaps';
    pos:=(r->'game'->>'ball')::integer;
    for step in select value from jsonb_array_elements(r->'game'->'swaps') loop
      if pos=(step->>0)::integer then pos:=(step->>1)::integer; elsif pos=(step->>1)::integer then pos:=(step->>0)::integer; end if;
    end loop;
    r:=public.play_luke_gamble('gb-test',1,'shell','pick',pos);
    assert (r->'outcome'->>'win')::boolean and (r->'outcome'->>'at')::integer=pos,'Right cup wins';
    n:=n+1;
    exit when r->'game'->>'status'<>'playing';
    assert (r->'game'->>'ball')::integer=pos,'The next round starts where the nugget ended';
  end loop;
  assert n=5 and r->'game'->>'status'='won','Five rounds to win';
  assert (r->'state'->'scores'->'shell'->>'points')::integer=100,'All five rounds give max';
end $$;
select set_config('request.jwt.claim.sub','a9000000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; pos integer; step jsonb; begin
  -- Feil kopp: alt tapt.
  perform public.play_luke_gamble('gb-test',1,'shell','start');
  r:=public.play_luke_gamble('gb-test',1,'shell','shuffle');
  pos:=(r->'game'->>'ball')::integer;
  for step in select value from jsonb_array_elements(r->'game'->'swaps') loop
    if pos=(step->>0)::integer then pos:=(step->>1)::integer; elsif pos=(step->>1)::integer then pos:=(step->>0)::integer; end if;
  end loop;
  r:=public.play_luke_gamble('gb-test',1,'shell','pick',(pos+1)%3);
  assert not (r->'outcome'->>'win')::boolean and r->'game'->>'status'='lost','Wrong cup loses';
  assert (r->'state'->'scores'->'shell'->>'points')::integer=0 and (r->'state'->'scores'->'shell'->>'done')::boolean,'Lost gives 0 and is done';
  -- Prøv lykken: spill til det er avgjort; taper man, får man 0, ellers maks.
  perform public.play_luke_gamble('gb-test',1,'luck','start');
  loop
    r:=public.play_luke_gamble('gb-test',1,'luck','pick');
    exit when r->'game'->>'status'<>'playing';
  end loop;
  assert (r->'state'->'scores'->'luck'->>'points')::integer=case when r->'game'->>'status'='lost' then 0 else 60 end,'Luck ends lost (0) or won (60)';
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.luke_entries where calendar_id='gb-test')=4,'Four finished games';
end $$;
rollback;
select 'Gamble: start, stop, luck, shell, lose all, win max' as result;
