begin;
insert into auth.users(id,email,email_confirmed_at) select ('ae000000-0000-4000-8000-00000000000'||g)::uuid,'sp'||g||'@example.invalid',now() from generate_series(1,7) g;
insert into public.luke_calendars(id,owner_id,document) values ('sp-test','ae000000-0000-4000-8000-000000000001','{"year":2020,"doors":[]}'::jsonb);
insert into public.luke_members(calendar_id,user_id,joined_at) select 'sp-test',('ae000000-0000-4000-8000-00000000000'||g)::uuid,'2020-11-30 12:00+00' from generate_series(2,6) g;
create temp table before_pairs as select user_id,partner from public.luke_duel_pairs('sp-test',2,'steal');
-- En ny deltaker kommer til midt på dagen.
insert into public.luke_members(calendar_id,user_id,joined_at) values ('sp-test','ae000000-0000-4000-8000-000000000007','2020-12-02 18:00+00');
do $$ begin
  assert not exists(select 1 from before_pairs b join public.luke_duel_pairs('sp-test',2,'steal') a on a.user_id=b.user_id where a.partner is distinct from b.partner),'A late joiner does not change existing pairs';
  assert (select partner from public.luke_duel_pairs('sp-test',2,'steal') where user_id='ae000000-0000-4000-8000-000000000007') is not null,'A lone late joiner gets a random partner right away';
  assert (select count(*) from public.luke_duel_pairs('sp-test',3,'steal') where partner is not null)=6,'Next day everyone is drawn together again';
end $$;
rollback;
select 'Stable pairs: late joiners never shift the day''s steal and rps pairs' as result;
