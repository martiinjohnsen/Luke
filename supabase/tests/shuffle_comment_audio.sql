begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('af000000-0000-4000-8000-000000000001','shuffle-owner@example.invalid',now()),
 ('af000000-0000-4000-8000-000000000002','shuffle-player@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values
 ('shuffle-test','af000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
   'questions',jsonb_build_array(jsonb_build_object('type','order','title','Rekkefølge','options',jsonb_build_array('A','B','C'),
     'answerIndex',0,'explanation','Bra!','explanationAudio','data:audio/mp4;base64,AAAA','shuffle',jsonb_build_array(2,0,1),'points',1))))));
insert into public.luke_members(calendar_id,user_id) values('shuffle-test','af000000-0000-4000-8000-000000000002');
do $$ declare doc jsonb; begin
  doc:=public.luke_public_document((select document from public.luke_calendars where id='shuffle-test'),'shuffle-test');
  assert doc->'doors'->0->'questions'->0->'options'='["C","A","B"]'::jsonb,'Owner-chosen order is what the recipient sees';
  assert doc->'doors'->0->'questions'->0->'shuffle' is null,'The chosen order itself is not sent';
  assert doc->'doors'->0->'questions'->0->'explanationAudio' is null,'Audio comment is hidden before answering';
  assert public.luke_question_perm('{"options":["A","B"],"shuffle":[0,0]}'::jsonb,'1-0-x')=public.luke_order_perm('1-0-x',2),'Invalid order falls back to the random one';
  assert public.luke_question_key(1,0,'{"title":"x","explanationAudio":"a"}'::jsonb)=public.luke_question_key(1,0,'{"title":"x"}'::jsonb),'Audio comment does not change the key';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','af000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.submit_luke_answer('shuffle-test',1,0,'{"order":[1,2,0]}'::jsonb);
  assert (r->'attempt'->'result'->>'correct')::boolean,'Grading follows the owner-chosen order';
  assert r->'attempt'->'result'->>'explanationAudio'='data:audio/mp4;base64,AAAA','Audio comment is returned after answering';
end $$;
reset role;
do $$ declare p jsonb; begin
  p:=public.luke_preview_payload('{"opened":[1],"answers":{"1-0-abc":{"order":[1,0],"seconds":12.3456}}}'::jsonb);
  assert (p->'answers'->'1-0-abc'->>'seconds')::numeric=12.346,'Preview keeps the time used';
end $$;
rollback;
select 'Owner-chosen order, audio comments and preview time are handled on the server' as result;
