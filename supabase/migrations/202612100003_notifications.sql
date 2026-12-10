-- Varsler i appen (bjella øverst, 10. des. 2026): hvert varsel som sendes (hilsen eller utfordring til eieren,
-- påminnelse til deltakere), lagres også her, så det kan leses i appen selv om varsler ikke er slått på på enheten.
-- Bare tjeneren (appens nøkkel) legger til; hver bruker leser og markerer sine egne. Høyst 100 per bruker.
begin;

create table if not exists public.luke_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  heading text not null check (length(heading) between 1 and 200),
  body text not null check (length(body) between 1 and 500),
  url text not null check (url ~ '^/' and length(url) <= 500),
  tag text check (length(tag) <= 300),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists luke_notifications_user on public.luke_notifications(user_id, created_at desc);
create unique index if not exists luke_notifications_tag on public.luke_notifications(user_id, tag) where tag is not null;
alter table public.luke_notifications enable row level security;
revoke all on public.luke_notifications from public,anon,authenticated;

-- Samme tag (f.eks. samme påminnelse igjen): varselet flyttes øverst og blir ulest igjen i stedet for å ligge dobbelt.
create or replace function public.luke_add_notification(p_user uuid,p_heading text,p_body text,p_url text,p_tag text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_user is null then return; end if;
  insert into public.luke_notifications(user_id,heading,body,url,tag) values(p_user,left(p_heading,200),left(p_body,500),p_url,p_tag)
    on conflict(user_id,tag) where tag is not null do update set heading=excluded.heading,body=excluded.body,url=excluded.url,created_at=now(),read_at=null;
  delete from public.luke_notifications where user_id=p_user and id in (
    select id from public.luke_notifications where user_id=p_user order by created_at desc offset 100);
end $$;

create or replace function public.get_luke_notifications() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',n.id,'heading',n.heading,'body',n.body,'url',n.url,'createdAt',n.created_at,'read',n.read_at is not null)
    order by n.created_at desc),'[]')
  from (select * from public.luke_notifications where user_id=public.luke_require_user() order by created_at desc limit 50) n
$$;

-- Markerer varslene som lest (null: alle).
create or replace function public.read_luke_notifications(p_ids uuid[] default null) returns void
language sql security definer set search_path='' as $$
  update public.luke_notifications set read_at=now()
    where user_id=public.luke_require_user() and read_at is null and (p_ids is null or id=any(p_ids));
$$;

revoke all on function public.luke_add_notification(uuid,text,text,text,text),public.get_luke_notifications(),public.read_luke_notifications(uuid[]) from public,anon,authenticated;
grant execute on function public.luke_add_notification(uuid,text,text,text,text) to service_role;
grant execute on function public.get_luke_notifications(),public.read_luke_notifications(uuid[]) to authenticated;
notify pgrst,'reload schema';
commit;
