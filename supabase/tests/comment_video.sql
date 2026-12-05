begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('c7000000-0000-4000-8000-000000000001','cv-owner@example.invalid',now()),
 ('c7000000-0000-4000-8000-000000000002','cv-a@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values
 ('cv-test','c7000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
   jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('challenge'),
     'challenge',jsonb_build_object('title','Vis oss noe','body','')))));
insert into public.luke_members(calendar_id,user_id) values('cv-test','c7000000-0000-4000-8000-000000000002');
do $$ begin
  assert public.luke_question_key(1,0,'{"title":"Q","explanationVideo":"https://youtu.be/dQw4w9WgXcQ"}')=public.luke_question_key(1,0,'{"title":"Q"}'),'A comment video does not change the answer key';
  assert not (public.luke_safe_question('{"title":"Q","type":"choice","options":["a","b"],"answerIndex":0,"explanationVideo":"https://youtu.be/dQw4w9WgXcQ"}','k') ? 'explanationVideo'),'The comment video is hidden before answering';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','c7000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  begin perform public.submit_luke_entry('cv-test',1,'challenge','{"video":"https://example.com/x"}'); raise exception 'bad video accepted';
  exception when others then if sqlerrm='bad video accepted' then raise; end if; end;
  r:=public.submit_luke_entry('cv-test',1,'challenge','{"video":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}');
  assert r->'entries'->'challenge'->'value'->>'video'='https://www.youtube.com/watch?v=dQw4w9WgXcQ','A video-only challenge entry is stored';
end $$;
reset role;
rollback;
select 'Comment videos stay hidden until answered and do not change keys; challenge entries accept YouTube links' as result;
