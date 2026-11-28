begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('ae000000-0000-4000-8000-000000000001','sentence-owner@example.invalid',now()),
 ('ae000000-0000-4000-8000-000000000002','sentence-player@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values
 ('sentence-test','ae000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(jsonb_build_object(
   'day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('map','quiz'),
   'map',jsonb_build_object('query','Holmenkollen, Oslo','url',''),
   'questions',jsonb_build_array(jsonb_build_object('type','order','sentence',true,'exactOrder',true,'title','Et ordtak',
     'options',jsonb_build_array('det','er','det','som','teller'),'answerIndex',0,'explanation','','points',3,'timeLimit',60,'timedGroup','quiz')))
 )));
insert into public.luke_members(calendar_id,user_id) values('sentence-test','ae000000-0000-4000-8000-000000000002');
do $$ declare doc jsonb; begin
  doc:=public.luke_public_document((select document from public.luke_calendars where id='sentence-test'),'sentence-test');
  assert doc->'doors'->0->'map'->>'query'='Holmenkollen, Oslo','Map block is kept for recipients';
  assert doc->'doors'->0->'questions'->0->>'title'='Setningsgåte','Placeholder is titled as a sentence puzzle';
  assert (doc->'doors'->0->'questions'->0->>'sentence')::boolean,'Placeholder says it is a sentence puzzle';
  assert position('teller' in (doc->'doors'->0)::text)=0,'Words are hidden before start';
end $$;
do $$ begin
  begin
    update public.luke_calendars set document=jsonb_set(document,'{doors,0,contentOrder}','["kart"]') where id='sentence-test';
    raise exception 'unknown block accepted';
  exception when others then if sqlerrm='unknown block accepted' then raise; end if; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','ae000000-0000-4000-8000-000000000002',true);
create temp table started as select public.start_luke_timed_quiz('sentence-test',1,'quiz') as r;
reset role;
create temp table solved as select (select array_agg(o-1 order by p) from unnest(public.luke_order_perm(r->'questions'->0->'question'->'remote'->>'key',5)) with ordinality u(p,o)) as solution, r from started;
grant select on solved to authenticated;
set local role authenticated;
do $$ declare r jsonb; solution integer[]; swapped integer[]; begin
  select s.r,s.solution into r,solution from solved s;
  assert jsonb_array_length(r->'questions'->0->'question'->'options')=5,'Start reveals the words';
  -- Bytt de to «det» (original plass 0 og 2): setningen leses likt og skal være riktig.
  swapped:=solution; swapped[1]:=solution[3]; swapped[3]:=solution[1];
  r:=public.submit_luke_answer('sentence-test',1,0,jsonb_build_object('order',to_jsonb(swapped)));
  assert (r->'attempt'->'result'->>'correct')::boolean,'Identical words in swapped places count as right';
  assert (r->'attempt'->'result'->>'score')::numeric>3,'Correct sentence gets points with speed bonus';
end $$;
reset role;
rollback;
select 'Map blocks are allowed and sentence puzzles stay hidden, timed and fair with repeated words' as result;
