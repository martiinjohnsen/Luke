begin;
insert into auth.users(id,email,email_confirmed_at) select ('ae000000-0000-4000-8000-00000000000'||g)::uuid,'pz'||g||'@example.invalid',now() from generate_series(1,5) g;
-- I fjor: alle dagene er over.
create temp table pz as select extract(year from now() at time zone 'Europe/Oslo')::integer-1 y;
insert into public.luke_calendars(id,owner_id,document,created_at) select 'pz-test','ae000000-0000-4000-8000-000000000001',
  jsonb_build_object('year',y,'doors',jsonb_build_array(
    jsonb_build_object('day',1,'kind','message','title','','body','','challenge',jsonb_build_object('title','Gjør noe','body','','maxScore',100)),
    jsonb_build_object('day',2,'kind','message','title','','body','','challenge',jsonb_build_object('title','Gjør mer','body','','maxScore',100)))),
  make_timestamptz(y,11,1,0,0,0,'Europe/Oslo') from pz;
insert into public.luke_members(calendar_id,user_id,joined_at) select 'pz-test',('ae000000-0000-4000-8000-00000000000'||g)::uuid,now()-interval '400 days' from generate_series(2,5) g;
insert into public.luke_media(path,calendar_id,user_id,day,scope,mime_type,bytes,uploaded_at,created_at)
  values('pz-test/door/1/ae000000-0000-4000-8000-000000000001/'||repeat('a',64)||'.jpg','pz-test','ae000000-0000-4000-8000-000000000001',1,'door','image/jpeg',100,now(),now());
-- Premie til topp 2 på dag 1 (gavekort og bilde), topp 1 på dag 2.
update public.luke_calendars set document=jsonb_set(jsonb_set(document,'{doors,0,prize}',jsonb_build_object('places',2,'door',jsonb_build_object('day',1,'kind','message','title','','body','Gratulerer!',
  'contentOrder',jsonb_build_array('giftcard','image'),'giftCard',jsonb_build_object('merchant','Kino','amount',200,'currency','NOK','code','HEMMELIG','url','','expiresOn',''),
  'image','luke-media:pz-test/door/1/ae000000-0000-4000-8000-000000000001/'||repeat('a',64)||'.jpg'))),
  '{doors,1,prize}',jsonb_build_object('places',1,'door',jsonb_build_object('day',2,'kind','message','title','','body','Ja!'))) where id='pz-test';
-- Konkurranser kan ikke være en premie.
do $$ begin
  begin
    update public.luke_calendars set document=jsonb_set(document,'{doors,0,prize,door,challenge}','{"title":"x","body":""}') where id='pz-test';
    raise exception 'should fail';
  exception when others then assert sqlerrm='Ugyldig premie.','Competitions are not allowed in a prize: '||sqlerrm; end;
end $$;
insert into public.luke_entries(calendar_id,user_id,day,block,value,score) values
  ('pz-test','ae000000-0000-4000-8000-000000000002',1,'challenge','{"text":"a"}',80),
  ('pz-test','ae000000-0000-4000-8000-000000000003',1,'challenge','{"text":"b"}',50),
  ('pz-test','ae000000-0000-4000-8000-000000000004',1,'challenge','{"text":"c"}',20),
  ('pz-test','ae000000-0000-4000-8000-000000000002',2,'challenge','{"text":"d"}',90),
  ('pz-test','ae000000-0000-4000-8000-000000000003',2,'challenge','{"text":"e"}',null);
-- Mottakerne får kalenderen uten premiene.
do $$ begin
  assert (select bool_and(not (x ? 'prize')) from public.luke_calendars c,jsonb_array_elements(public.luke_public_document(c.document,c.id)->'doors') x where c.id='pz-test'),'Prizes are removed from the recipient document';
end $$;
-- Taperen: ingen premie og ingen tilgang til bildet.
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000004',true);
do $$ begin
  assert public.get_luke_prizes('pz-test')='[]'::jsonb,'Third place does not get a top-2 prize';
  assert not public.luke_media_can_read('pz-test/door/1/ae000000-0000-4000-8000-000000000001/'||repeat('a',64)||'.jpg'),'Losers cannot read prize media';
end $$;
-- 1. plass: premien fra dag 1; dag 2 venter fordi en innsending ikke har fått poeng.
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  assert not public.luke_media_can_read('pz-test/door/1/ae000000-0000-4000-8000-000000000001/'||repeat('a',64)||'.jpg'),'No media access before the prize is claimed';
  r:=public.get_luke_prizes('pz-test');
  assert jsonb_array_length(r)=1 and (r->0->>'day')::integer=1 and (r->0->>'rank')::integer=1 and r->0->'door'->'giftCard'->>'code'='HEMMELIG','Winner gets the day 1 prize: '||r::text;
  assert public.luke_media_can_read('pz-test/door/1/ae000000-0000-4000-8000-000000000001/'||repeat('a',64)||'.jpg'),'Winners can read prize media';
end $$;
-- 2. plass får topp 2-premien.
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000003',true);
do $$ begin assert (public.get_luke_prizes('pz-test')->0->>'rank')::integer=2,'Second place gets a top-2 prize'; end $$;
-- Når utfordringen på dag 2 har fått poeng, deles premien ut.
update public.luke_entries set score=10 where calendar_id='pz-test' and day=2 and user_id='ae000000-0000-4000-8000-000000000003';
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000002',true);
do $$ begin assert jsonb_array_length(public.get_luke_prizes('pz-test'))=2,'Day 2 prize after all entries are scored'; end $$;
-- Premien beholdes selv om poengene endres senere.
update public.luke_entries set score=0 where calendar_id='pz-test' and day=1 and user_id='ae000000-0000-4000-8000-000000000002';
do $$ begin assert jsonb_array_length(public.get_luke_prizes('pz-test'))=2,'Claimed prizes are kept'; end $$;
-- Sammenlagt beste: dag 3 vinnes av den som leder sammenlagt etter dagen, ikke av dagens beste.
do $$ begin
  begin
    update public.luke_calendars set document=jsonb_set(document,'{doors,0,prize,basis}','"week"') where id='pz-test';
    raise exception 'should fail';
  exception when others then assert sqlerrm='Ugyldig premie.','Unknown prize basis is rejected: '||sqlerrm; end;
end $$;
update public.luke_calendars set document=jsonb_set(document,'{doors}',(document->'doors')||jsonb_build_array(jsonb_build_object('day',3,'kind','message','title','','body','',
  'challenge',jsonb_build_object('title','Enda mer','body','','maxScore',100),
  'prize',jsonb_build_object('places',1,'basis','total','door',jsonb_build_object('day',3,'kind','message','title','','body','Sammenlagt!'))))) where id='pz-test';
insert into public.luke_entries(calendar_id,user_id,day,block,value,score) values
  ('pz-test','ae000000-0000-4000-8000-000000000002',3,'challenge','{"text":"f"}',0),
  ('pz-test','ae000000-0000-4000-8000-000000000004',3,'challenge','{"text":"g"}',60);
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000004',true);
do $$ begin assert not exists(select 1 from jsonb_array_elements(public.get_luke_prizes('pz-test')) x where (x->>'day')::integer=3),'The best of the day does not win a total prize'; end $$;
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.get_luke_prizes('pz-test');
  assert jsonb_array_length(r)=3 and r->2->>'basis'='total' and (r->2->>'rank')::integer=1,'The overall leader wins the total prize: '||r::text;
end $$;
-- Medlemmer som ikke deltok, får ingenting.
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000005',true);
do $$ begin assert public.get_luke_prizes('pz-test')='[]'::jsonb,'Non-players get no prize'; end $$;
rollback;
select 'Prizes: hidden from recipients, given to the top places when the day is over, waiting for challenge scores, kept once claimed, total prizes to the overall leader' as result;
