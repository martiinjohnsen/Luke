begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a9400000-0000-4000-8000-000000000001','gr-owner@example.invalid',now()),('a9400000-0000-4000-8000-000000000002','gr-a@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('gr-test','a9400000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('luck','shell'),
    'luck',jsonb_build_object('maxScore',60),'shell',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('gr-test','a9400000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','a9400000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; again jsonb; round integer; ok boolean; i integer; begin
  -- Prøv lykken: samme valg sendt to ganger gir samme utfall og spiller ikke neste runde.
  perform public.play_luke_gamble('gr-test',1,'luck','start');
  for i in 1..5 loop
    round:=(public.play_luke_gamble('gr-test',1,'luck','state')->'game'->>'round')::integer;
    exit when public.play_luke_gamble('gr-test',1,'luck','state')->'game'->>'status'<>'playing';
    r:=public.play_luke_gamble('gr-test',1,'luck','pick',100+round*10);
    again:=public.play_luke_gamble('gr-test',1,'luck','pick',100+round*10);
    assert again->'outcome'=r->'outcome','A resent luck pick gives the same outcome';
    assert round>0 or (r->'outcome'->>'win')::boolean,'The first luck round always wins';
    assert again->'game'->'round'=r->'game'->'round' and again->'game'->'status'=r->'game'->'status','A resent luck pick does not play another round';
  end loop;
  -- Koppelek: samme kopp sendt to ganger gir samme utfall.
  perform public.play_luke_gamble('gr-test',1,'shell','start');
  perform public.play_luke_gamble('gr-test',1,'shell','shuffle');
  r:=public.play_luke_gamble('gr-test',1,'shell','pick',101);
  again:=public.play_luke_gamble('gr-test',1,'shell','pick',101);
  assert again->'outcome'=r->'outcome' and again->'game'=r->'game','A resent shell pick gives the same outcome';
  -- Et gammelt valg for en tidligere runde spilles ikke på nytt, og runden må stemme.
  if r->'game'->>'status'='playing' then
    perform public.play_luke_gamble('gr-test',1,'shell','shuffle');
    ok:=false; begin perform public.play_luke_gamble('gr-test',1,'shell','pick',100+5*10); exception when others then ok:=true; end;
    assert ok,'A pick for the wrong round is rejected';
    -- Gamle klienter (bare koppen) virker fortsatt.
    perform public.play_luke_gamble('gr-test',1,'shell','pick',0);
    if public.play_luke_gamble('gr-test',1,'shell','state')->'game'->>'status'='playing' then
      perform public.play_luke_gamble('gr-test',1,'shell','stop');
      perform public.play_luke_gamble('gr-test',1,'shell','stop');
    end if;
  end if;
end $$;
reset role;
do $$ begin assert (select count(*) from public.luke_entries where calendar_id='gr-test' and block in ('shell','luck'))<=2,'One entry per game'; end $$;
rollback;
select 'Gamble retries: a resent pick gives the same outcome and never plays another round' as result;
