begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('d1000000-0000-4000-8000-000000000001','pr-owner@example.invalid',now()),('d1000000-0000-4000-8000-000000000002','pr-a@example.invalid',now()),
 ('d1000000-0000-4000-8000-000000000003','pr-out@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values('pr-test','d1000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors','[]'::jsonb));
insert into public.luke_members(calendar_id,user_id) values('pr-test','d1000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  perform public.set_luke_reaction('pr-test','  Hurra!  ','shout');
  r:=public.get_luke_reactions('pr-test');
  assert r->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'text'='Hurra!','Member sees own reaction under the participant id';
  assert r->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'style'='shout','Style is stored';
  perform public.set_luke_reaction('pr-test','Hmm','nonsense');
  assert public.get_luke_reactions('pr-test')->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'style'='speech','Unknown style falls back to speech';
  perform public.set_luke_reaction('pr-test',repeat('x',40),'speech');
  assert char_length(public.get_luke_reactions('pr-test')->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'text')=10,'Words are cut to 10 characters';
  perform public.set_luke_reaction('pr-test','  heisan   det er ','thought');
  assert public.get_luke_reactions('pr-test')->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'text'='heisan','Only the first word is kept';
  perform public.set_luke_reaction('pr-test','🎉 og mer','speech');
  assert public.get_luke_reactions('pr-test')->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'text'='🎉','A single emoji is kept';
  perform public.set_luke_reaction('pr-test','Blåbærsyltetøy','speech');
  assert public.get_luke_reactions('pr-test')->md5('pr-test:d1000000-0000-4000-8000-000000000002')->>'text'='Blåbærsylt','Norwegian letters count as letters';
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert public.get_luke_reactions('pr-test')->'d1000000-0000-4000-8000-000000000002'->>'text' is not null,'Owner sees reactions under the real participant id';
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000003',true);
do $$ begin
  begin perform public.set_luke_reaction('pr-test','Hei','speech'); assert false,'Outsider cannot react';
  exception when insufficient_privilege then null; end;
  begin perform public.get_luke_reactions('pr-test'); assert false,'Outsider cannot read';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
do $$ begin
  perform public.set_luke_reaction('pr-test','','speech');
  assert public.get_luke_reactions('pr-test')='{}'::jsonb,'Empty text removes the reaction';
end $$;
reset role;
rollback;
select 'Podium reactions: one word, members set and clear, everyone in the calendar reads, outsiders blocked' as result;
