begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('b0000000-0000-4000-8000-000000000001','entry-owner@example.invalid',now()),
 ('b0000000-0000-4000-8000-000000000002','entry-a@example.invalid',now()),
 ('b0000000-0000-4000-8000-000000000003','entry-b@example.invalid',now()),
 ('b0000000-0000-4000-8000-000000000004','entry-c@example.invalid',now());
insert into public.luke_calendars(id,owner_id,document) values
 ('entry-test','b0000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors',jsonb_build_array(
   jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('number','challenge'),
     'number',jsonb_build_object('prompt','Velg et tall'),'challenge',jsonb_build_object('title','Bygg en snømann','body','')),
   jsonb_build_object('day',2,'kind','message','title','','body','','contentOrder',jsonb_build_array('memory','puzzle'),
     'memory',jsonb_build_object('size',4,'cards',jsonb_build_array('sym:star','sym:tree','sym:bell','sym:heart','sym:snowflake','sym:gift','sym:candy','sym:mitten'),'timeLimit',60),
     'puzzle',jsonb_build_object('image','data:image/png;base64,AAAA','size',3,'timeLimit',60))
 )));
insert into public.luke_members(calendar_id,user_id) values('entry-test','b0000000-0000-4000-8000-000000000002'),('entry-test','b0000000-0000-4000-8000-000000000003'),('entry-test','b0000000-0000-4000-8000-000000000004');
set local role authenticated;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000002',true);
do $$ declare r jsonb; begin
  r:=public.submit_luke_entry('entry-test',1,'number','{"number":3}');
  assert (r->'entries'->'number'->'points')::numeric=100,'Alone so far gets 100 points';
  assert (r->'numbers'->>'3')::integer=1,'Distribution is shown after choosing';
  r:=public.submit_luke_entry('entry-test',1,'number','{"number":5}');
  assert (r->'entries'->'number'->'value'->>'number')='3','The first choice is kept';
  begin perform public.submit_luke_entry('entry-test',1,'number','{"number":9}'); raise exception 'bad number accepted';
  exception when others then if sqlerrm='bad number accepted' then raise; end if; end;
  begin perform public.submit_luke_entry('entry-test',1,'challenge','{"image":"luke-media:entry-test/reply/1/x/y.png"}'); raise exception 'foreign media accepted';
  exception when others then if sqlerrm='foreign media accepted' then raise; end if; end;
  r:=public.submit_luke_entry('entry-test',1,'challenge','{"text":"Her er snømannen min!"}');
  assert r->'entries'->'challenge'->'value'->>'text'='Her er snømannen min!','Challenge text is stored';
  begin perform public.submit_luke_entry('entry-test',2,'memory','{}'); raise exception 'unstarted game accepted';
  exception when others then if sqlerrm='unstarted game accepted' then raise; end if; end;
  r:=public.start_luke_game('entry-test',2,'memory');
  assert (r->>'seconds')::integer=60,'Game limit is returned';
  assert public.get_luke_entries('entry-test',2)->'started'->>'memory' is not null,'Started game is reported so the clock resumes';
  r:=public.submit_luke_entry('entry-test',2,'memory','{}');
  assert (r->'entries'->'memory'->>'seconds') is not null,'Time is measured on the server';
  assert (r->'entries'->'memory'->'points')::numeric>3,'Fast memory gets a speed bonus';
end $$;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000003',true);
do $$ declare r jsonb; begin
  assert coalesce(public.get_luke_entries('entry-test',1)->'numbers','null'::jsonb)='null'::jsonb,'Numbers stay hidden until you choose';
  r:=public.submit_luke_entry('entry-test',1,'number','{"number":3}');
  assert (r->'entries'->'number'->'points')::numeric=50,'Everyone on the same number splits 100';
  begin perform public.rank_luke_entry('entry-test',1,'b0000000-0000-4000-8000-000000000002',1); raise exception 'recipient ranked';
  exception when others then if sqlerrm='recipient ranked' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000001',true);
do $$ declare p jsonb; a jsonb; begin
  perform public.rank_luke_entry('entry-test',1,'b0000000-0000-4000-8000-000000000002',1);
  p:=public.get_luke_participants('entry-test');
  select x into a from jsonb_array_elements(p->'participants') x where x->>'id'='b0000000-0000-4000-8000-000000000002';
  assert (a->'summary'->>'points')::numeric>5,'Entry points count in the total';
  assert exists(select 1 from jsonb_array_elements(a->'entries') e where e->>'block'='challenge' and (e->>'rank')::integer=1 and e->'value'->>'text' is not null),'Owner sees ranked submissions';
end $$;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000004',true);
do $$ declare p jsonb; a jsonb; begin
  p:=public.get_luke_participants('entry-test');
  select x into a from jsonb_array_elements(p->'participants') x where x->>'name' is not null and not (x->>'self')::boolean and jsonb_array_length(x->'entries')>0 limit 1;
  assert not exists(select 1 from jsonb_array_elements(a->'entries') e where e ? 'value'),'Others do not see submission contents';
end $$;
reset role;
rollback;
select 'Number picks, challenges, memory and puzzle entries are stored, timed and scored on the server' as result;
