-- Eieren kan sette en annen partner for én deltaker i del eller stjel / stein, saks, papir (enveis:
-- den nye partneren beholder sin egen). Brukes 3. des. for Mina på luke 2 i hovedkalenderen.
begin;
create table if not exists public.luke_pair_overrides (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  day integer not null check(day between 1 and 24),
  block text not null check(block in ('steal','rps')),
  user_id uuid not null references auth.users(id) on delete cascade,
  partner uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(calendar_id,day,block,user_id)
);
alter table public.luke_pair_overrides enable row level security;
revoke all on public.luke_pair_overrides from public,anon,authenticated;
create or replace function public.luke_duel_pairs(p_calendar_id text,p_day integer,p_block text)
returns table(user_id uuid,partner uuid,final_partner uuid,choice text,other text,ended boolean)
language sql stable security definer set search_path='' as $$
with cal as (select c.document doc,c.created_at made from public.luke_calendars c where c.id=p_calendar_id
), people as (
  -- De som var med da dagen startet, trekkes i fast rekkefølge; de som kommer til senere, pares bare med hverandre.
  select m.user_id,m.joined_at>=make_timestamptz(((select doc from cal)->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo') late,m.joined_at
  from public.luke_members m where m.calendar_id=p_calendar_id
    and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=m.user_id)
), ranked as (
  select p.user_id,p.late,row_number() over(partition by p.late order by case when not p.late then md5(p_calendar_id||':'||p_day||':'||p_block||':'||p.user_id) end,p.joined_at,p.user_id) rn,
    count(*) over(partition by p.late) n,
    e.value->>'choice' any_choice,e.created_at at,
    -- Valg gjort før dagen var over teller for alle. Et sent valg møter partnerens valg (hvis partneren valgte før),
    -- ellers en tilfeldig deltaker som valgte før – uten å endre noe for dem.
    case when e.created_at<public.luke_deadline((select made from cal),((select doc from cal)->>'year')::integer,p_day) then e.value->>'choice' end choice
  from people p left join public.luke_entries e on e.calendar_id=p_calendar_id and e.user_id=p.user_id and e.day=p_day and e.block=p_block
), grouped as (
  select r.*,(select b.user_id from ranked b where b.late=r.late and b.rn=case when r.n<2 then 0 when r.rn%2=1 and r.rn<r.n then r.rn+1 when r.rn%2=0 then r.rn-1 else 1 end) group_partner
  from ranked r
), paired as (
  -- Står noen alene (kom sent uten andre nye), får de en tilfeldig deltaker som partner med en gang.
  -- Det gjelder bare den ene veien: den tilfeldige beholder sin egen partner og merker ingenting.
  select g.*,coalesce((select v.partner from public.luke_pair_overrides v where v.calendar_id=p_calendar_id and v.day=p_day and v.block=p_block and v.user_id=g.user_id),g.group_partner,(select o.user_id from ranked o where o.user_id<>g.user_id
    order by o.late,md5(p_calendar_id||':'||p_day||':'||p_block||':lone:'||g.user_id||':'||o.user_id) limit 1)) partner
  from grouped g
), backup as (
  select a.user_id,(select o.user_id from ranked o where o.user_id<>a.user_id
      and (o.choice is not null or (a.choice is null and a.at is not null and o.at<a.at))
    order by md5(p_calendar_id||':'||p_day||':'||case when p_block='steal' then '' else p_block||':' end||a.user_id||':'||o.user_id) limit 1) other_id from ranked a
), seen as (
  -- Partnerens valg slik denne deltakeren møter det: i tide-valg for alle, eller et tidligere valg for den som valgte sent.
  select a.*,case when b.choice is not null then b.choice when a.choice is null and a.at is not null and b.at<a.at then b.any_choice end partner_choice
  from paired a left join ranked b on b.user_id=a.partner
)
select a.user_id,a.partner,
  case when a.partner_choice is not null then a.partner else k.other_id end,
  a.any_choice,
  coalesce(a.partner_choice,(select coalesce(o.choice,o.any_choice) from ranked o where o.user_id=k.other_id)),
  -- Avgjort så snart begge i paret har valgt, ellers når dagen er over (da kan partneren byttes).
  (a.any_choice is not null and a.partner_choice is not null)
    or now()>=make_timestamptz(((select doc from cal)->>'year')::integer,12,p_day,0,0,0,'Europe/Oslo')+interval '1 day'
from seen a join backup k on k.user_id=a.user_id
$$;
notify pgrst,'reload schema';
commit;
