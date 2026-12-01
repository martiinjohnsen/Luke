begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a9300000-0000-4000-8000-000000000001','st-owner@example.invalid',now()),('a9300000-0000-4000-8000-000000000002','st-a@example.invalid',now()),
 ('a9300000-0000-4000-8000-000000000003','st-b@example.invalid',now()),('a9300000-0000-4000-8000-000000000004','st-c@example.invalid',now()),
 ('a9300000-0000-4000-8000-000000000005','st-d@example.invalid',now()),('a9300000-0000-4000-8000-000000000006','st-e@example.invalid',now());
-- Neste år: dag 1 har ikke startet, så de tre som er med nå, trekkes til lag når dagen starter.
insert into public.luke_calendars(id,owner_id,document) values('st-test','a9300000-0000-4000-8000-000000000001',jsonb_build_object('year',extract(year from now())::integer+1,'doors',jsonb_build_array(
  jsonb_build_object('day',1,'kind','message','title','','body','','contentOrder',jsonb_build_array('teams'),'teams',jsonb_build_object('count',2,'prizes',jsonb_build_array(20,0))))));
insert into public.luke_members(calendar_id,user_id) values('st-test','a9300000-0000-4000-8000-000000000002'),('st-test','a9300000-0000-4000-8000-000000000003'),('st-test','a9300000-0000-4000-8000-000000000004');
create temp table st_before as select user_id,(rn-1)%2 team from public.luke_team_order('st-test',1);
-- To nye kommer til etter at dagen har startet: ingen bytter lag, og de nye fyller opp det minste laget først.
insert into public.luke_members(calendar_id,user_id,joined_at) values
  ('st-test','a9300000-0000-4000-8000-000000000005',make_timestamptz(extract(year from now())::integer+1,12,1,9,0,0,'Europe/Oslo')),
  ('st-test','a9300000-0000-4000-8000-000000000006',make_timestamptz(extract(year from now())::integer+1,12,1,10,0,0,'Europe/Oslo'));
do $$ declare small integer; begin
  assert (select count(*) from st_before b join public.luke_team_order('st-test',1) o on o.user_id=b.user_id where (o.rn-1)%2<>b.team)=0,'Nobody changes team when someone joins';
  select team into small from st_before group by team order by count(*) limit 1;
  assert (select (rn-1)%2 from public.luke_team_order('st-test',1) where user_id='a9300000-0000-4000-8000-000000000005')=small,'A newcomer joins the smallest team';
  assert (select count(*) from public.luke_team_order('st-test',1) where (rn-1)%2=0)=3 and (select count(*) from public.luke_team_order('st-test',1) where (rn-1)%2=1)=2,'Teams stay as even as possible';
  -- Dag 2 starter: alle fem stokkes på nytt.
  assert (select count(*) from public.luke_team_order('st-test',2))=5,'Everyone is drawn again the next day';
end $$;
select 'Stable teams: drawn when the day starts, newcomers fill the smallest team, nobody switches during the day' as result;
