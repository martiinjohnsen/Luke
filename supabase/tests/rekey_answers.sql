begin;
insert into auth.users(id,email,email_confirmed_at) select ('ab000000-0000-4000-8000-00000000000'||g)::uuid,'rk'||g||'@example.invalid',now() from generate_series(1,3) g;
insert into public.luke_calendars(id,owner_id,document) values ('rk-test','ab000000-0000-4000-8000-000000000001',
  '{"year":2020,"doors":[{"day":1,"kind":"quiz","title":"","body":"","questions":[{"id":"q1","type":"text","title":"Hva heter søsteren?","acceptedAnswers":["Hannah"],"options":[],"answerIndex":0},{"id":"q2","type":"choice","title":"Velg","options":["A","B","C"],"answerIndex":0}]}]}'::jsonb);
insert into public.luke_members(calendar_id,user_id,joined_at) select 'rk-test',('ab000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-01' from generate_series(2,3) g;
create temp table k0 as select public.luke_question_key(1,0,q->0) a,public.luke_question_key(1,1,q->1) b
  from (select public.luke_questions(public.luke_door_at(document,1),document) q from public.luke_calendars where id='rk-test') x;
insert into public.luke_answers(calendar_id,user_id,question_key,response,result) select 'rk-test',u::uuid,k0.a,jsonb_build_object('text',t),jsonb_build_object('correct',c,'score',0,'points',1)
  from k0,(values('ab000000-0000-4000-8000-000000000002','Hannah Johnsen',false),('ab000000-0000-4000-8000-000000000003','Hannah',true)) v(u,t,c);
insert into public.luke_answers(calendar_id,user_id,question_key,response,result) select 'rk-test',u::uuid,k0.b,jsonb_build_object('answers',jsonb_build_array(n)),jsonb_build_object('correct',n=0,'score',0,'points',1)
  from k0,(values('ab000000-0000-4000-8000-000000000002',1),('ab000000-0000-4000-8000-000000000003',0)) v(u,n);
-- Eieren godtar også «Hannah Johnsen» og endrer riktig alternativ til B.
update public.luke_calendars set document=jsonb_set(jsonb_set(document,'{doors,0,questions,0,acceptedAnswers}','["Hannah","Hannah Johnsen"]'),'{doors,0,questions,1,answerIndex}','1') where id='rk-test';
create temp table k1 as select public.luke_question_key(1,0,q->0) a,public.luke_question_key(1,1,q->1) b
  from (select public.luke_questions(public.luke_door_at(document,1),document) q from public.luke_calendars where id='rk-test') x;
do $$ begin
  assert (select a from k0)<>(select a from k1),'The key changes with the accepted answers';
  assert (select count(*) from public.luke_answers a,k1 where a.question_key=k1.a)=2,'Text answers follow the new key';
  assert (select bool_and((result->>'correct')::boolean) from public.luke_answers a,k1 where a.question_key=k1.a),'Both text answers are now right';
  assert (select (result->>'score')::numeric from public.luke_answers a,k1 where a.question_key=k1.a and a.user_id='ab000000-0000-4000-8000-000000000002')=1,'A regraded answer gets its points';
  assert (select (result->>'correct')::boolean from public.luke_answers a,k1 where a.question_key=k1.b and a.user_id='ab000000-0000-4000-8000-000000000002'),'Choice answers are regraded against the new right option';
  assert not (select (result->>'correct')::boolean from public.luke_answers a,k1 where a.question_key=k1.b and a.user_id='ab000000-0000-4000-8000-000000000003'),'The old right option is now wrong';
end $$;
-- Endres noe annet (teksten, poengene, tiden), følger svarene også med, og poengene regnes ut på nytt.
update public.luke_calendars set document=jsonb_set(document,'{doors,0,questions,0,title}','"Noe annet"') where id='rk-test';
create temp table k2 as select public.luke_question_key(1,0,q->0) a
  from (select public.luke_questions(public.luke_door_at(document,1),document) q from public.luke_calendars where id='rk-test') x;
do $$ begin
  assert (select a from k1)<>(select a from k2),'The key changes with the title';
  assert (select count(*) from public.luke_answers a,k2 where a.question_key=k2.a)=2,'Answers follow any edit of the question';
end $$;
-- Bytter spørsmålet type, blir svarene liggende.
update public.luke_calendars set document=jsonb_set(document,'{doors,0,questions,0,type}','"choice"') where id='rk-test';
do $$ begin
  assert (select count(*) from public.luke_answers a,k2 where a.question_key=k2.a)=2,'A new question type keeps answers under the old key';
end $$;
rollback;
select 'Rekey answers: any edit of an answered question moves and regrades the answers, a new question type does not' as result;
