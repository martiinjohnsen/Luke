begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('b8000000-0000-4000-8000-000000000001','er-owner@example.invalid',now()),('b8000000-0000-4000-8000-000000000002','er-a@example.invalid',now()),
 ('b8000000-0000-4000-8000-000000000003','er-b@example.invalid',now()),('b8000000-0000-4000-8000-000000000004','er-c@example.invalid',now()),
 ('b8000000-0000-4000-8000-000000000005','er-d@example.invalid',now());
-- Et år langt fram i tid: dagen er ikke over.
insert into public.luke_calendars(id,owner_id,document) values('er-test','b8000000-0000-4000-8000-000000000001',jsonb_build_object('year',2099,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('steal'),'steal',jsonb_build_object('maxScore',100)))));
insert into public.luke_members(calendar_id,user_id) values('er-test','b8000000-0000-4000-8000-000000000002'),('er-test','b8000000-0000-4000-8000-000000000003'),
  ('er-test','b8000000-0000-4000-8000-000000000004'),('er-test','b8000000-0000-4000-8000-000000000005');
do $$ declare r record; p record; begin
  assert not exists(select 1 from public.luke_steal_pairs('er-test',1) where ended),'Nothing is settled before anyone chooses';
  select * into r from public.luke_steal_pairs('er-test',1) limit 1;
  insert into public.luke_entries(calendar_id,user_id,day,block,value) values('er-test',r.user_id,1,'steal','{"choice":"share"}');
  assert not (select ended from public.luke_steal_pairs('er-test',1) where user_id=r.user_id),'Not settled while the partner has not chosen';
  insert into public.luke_entries(calendar_id,user_id,day,block,value) values('er-test',r.partner,1,'steal','{"choice":"steal"}');
  select * into p from public.luke_steal_pairs('er-test',1) where user_id=r.user_id;
  assert p.ended and p.final_partner=r.partner and p.other='steal','Settled as soon as both in the pair have chosen';
end $$;
rollback;
select 'Early results: a steal pair is settled as soon as both have chosen' as result;
