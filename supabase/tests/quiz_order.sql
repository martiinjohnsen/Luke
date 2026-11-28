begin;
insert into auth.users(id,email) values
 ('ef000000-0000-4000-8000-000000000011','order-owner@example.invalid'),
 ('ef000000-0000-4000-8000-000000000012','order-player@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('quiz-order-test','ef000000-0000-4000-8000-000000000011',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('quiz'),
   'questions',jsonb_build_array(
     jsonb_build_object('type','order','title','Rangér','options',jsonb_build_array('A','B','C','D'),'answerIndex',0,'points',4,'penalty',1,'explanation',''),
     jsonb_build_object('type','order','title','Igjen','options',jsonb_build_array('A','B','C'),'answerIndex',0,'points',3,'penalty',1,'explanation',''),
     jsonb_build_object('title','Vanlig','options',jsonb_build_array('Ja','Nei'),'answerIndex',0,'explanation',''),
     jsonb_build_object('type','order','title','Alt eller ingenting','options',jsonb_build_array('A','B','C'),'answerIndex',0,'points',5,'penalty',2,'exactOrder',true,'explanation','')
 )))));
insert into public.luke_members(calendar_id,user_id) values('quiz-order-test','ef000000-0000-4000-8000-000000000012');
-- What the recipient receives: shuffled options, never the correct order, no answer data.
do $$ declare doc jsonb; opts jsonb; begin
  doc:=public.luke_public_document((select document from public.luke_calendars where id='quiz-order-test'),'quiz-order-test');
  opts:=doc->'doors'->0->'questions'->0->'options';
  assert opts<>'["A","B","C","D"]'::jsonb,'Order options are shuffled for recipients';
  assert (select count(*) from jsonb_array_elements_text(opts))=4,'All options are kept';
  assert doc->'doors'->0->'questions'->1->'options'<>'["A","B","C"]'::jsonb,'Second order question is shuffled too';
  assert doc->'doors'->0->'questions'->2->'options'='["Ja","Nei"]'::jsonb,'Choice questions keep their order';
  perform set_config('test.correct',(select string_agg((o-1)::text,',' order by v) from jsonb_array_elements_text(opts) with ordinality t(v,o)),true);
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','ef000000-0000-4000-8000-000000000012',true);
do $$ declare answer jsonb; correct jsonb; mapped jsonb; hits integer; begin
  correct:=to_jsonb(string_to_array(current_setting('test.correct'),',')::integer[]);
  answer:=public.submit_luke_answer('quiz-order-test',1,0,jsonb_build_object('order',correct));
  assert (answer->'attempt'->'result'->>'correct')::boolean,'Correct order is right';
  assert (answer->'attempt'->'result'->>'score')::numeric=16,'Correct order gives points for every position';
  assert answer->'attempt'->'result'->'correctOrder'=correct,'Correct order is reported in displayed positions';
  assert answer->'attempt'->'result'->'answerOrder'='[0,1,2,3]'::jsonb,'Answer is mapped to the owner order';
  answer:=public.submit_luke_answer('quiz-order-test',1,1,'{"order":[0,1,2]}'::jsonb);
  mapped:=answer->'attempt'->'result'->'answerOrder';
  select count(*) into hits from jsonb_array_elements_text(mapped) with ordinality t(v,o) where v::integer=o-1;
  assert not (answer->'attempt'->'result'->>'correct')::boolean,'Starting order is never correct';
  assert (answer->'attempt'->'result'->>'score')::numeric=hits*3-(3-hits),'Per-position points minus penalty per wrong place';
  answer:=public.submit_luke_answer('quiz-order-test',1,3,'{"order":[0,1,2]}'::jsonb);
  assert (answer->'attempt'->'result'->>'score')::numeric=-2,'Exact order: wrong order costs the penalty once';
  begin
    perform public.submit_luke_answer('quiz-order-test',1,0,'{"order":[0,0,1,2]}'::jsonb);
  exception when others then null; end;
  begin
    perform public.submit_luke_answer('quiz-order-test',1,2,'{"answers":[0]}'::jsonb);
  end;
end $$;
reset role;
do $$ begin
  assert public.luke_preview_payload('{"opened":[1],"answers":{"1-0-abc":{"order":[2,0,1]}}}'::jsonb)->'answers'->'1-0-abc'->'order'='[2,0,1]'::jsonb,'Preview keeps the order as given';
  begin
    perform public.luke_preview_payload('{"opened":[1],"answers":{"1-0-abc":{"order":[1,1]}}}'::jsonb);
    raise exception 'duplicate order accepted';
  exception when raise_exception then
    if sqlerrm='duplicate order accepted' then raise; end if;
  end;
end $$;
rollback;
select 'Order questions shuffle for recipients, grade per position and keep preview order' as result;
