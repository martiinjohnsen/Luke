-- Brems på lagring (1. desember 2026): apper i en lagringsløkke tok hele tilkoblingspoolen. Høyst 5 lagringer per 10 s per person.
-- luke_save_rate lagrer også et kort sammendrag av siste lagring (kalender-ID-er, ikke innhold) for feilsøking.
begin;
create table if not exists public.luke_save_rate(user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null default now(),n integer not null default 0,total bigint not null default 0,last_patch jsonb,last_at timestamptz);
alter table public.luke_save_rate enable row level security;
revoke all on public.luke_save_rate from public,anon,authenticated;

create or replace function public.save_luke_workspace(p_changes jsonb, p_deletes jsonb, p_unfollow jsonb, p_preferences jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.luke_require_user(); item jsonb; doc jsonb; row public.luke_calendars; ident text; days integer;
begin
  if jsonb_typeof(p_changes) <> 'array' or jsonb_typeof(p_deletes) <> 'array' or jsonb_array_length(p_changes) > 100 then
    raise exception 'Ugyldig oppdatering.'; end if;
  -- Brems: høyst 5 lagringer per 10 s per person, så en app som havner i en løkke ikke tar ned tjenesten for alle.
  insert into public.luke_save_rate(user_id,window_start,n,last_patch,last_at) values(uid,now(),1,
      jsonb_build_object('changes',(select jsonb_agg(x->'document'->>'id') from jsonb_array_elements(p_changes) x),'deletes',p_deletes,'unfollow',p_unfollow,'prefs',p_preferences),now())
    on conflict(user_id) do update set
      n=case when public.luke_save_rate.window_start>now()-interval '10 seconds' then public.luke_save_rate.n+1 else 1 end,
      window_start=case when public.luke_save_rate.window_start>now()-interval '10 seconds' then public.luke_save_rate.window_start else now() end,
      total=public.luke_save_rate.total+1,last_patch=excluded.last_patch,last_at=now();
  if (select n from public.luke_save_rate where user_id=uid)>5 then
    raise exception 'Lagrer for ofte. Prøv igjen om litt.' using errcode='53400'; end if;
  -- Aldri vent lenge på en lås: da holdes tilkoblingene opp for alle (1. desember 2026).
  perform set_config('lock_timeout','3000',true);
  -- Avvis før låsing: kalendere man ikke kan redigere, og utdaterte versjoner. Da låser ugyldige lagringer aldri raden.
  if exists(select 1 from jsonb_array_elements(p_changes) x join public.luke_calendars c on c.id=x->'document'->>'id' where not public.luke_can_edit(c.id)) then
    raise exception 'Du kan ikke redigere denne kalenderen.' using errcode='42501'; end if;
  if exists(select 1 from jsonb_array_elements(p_changes) x join public.luke_calendars c on c.id=x->'document'->>'id'
    where x->>'expectedRevision' is null or c.revision<>(x->>'expectedRevision')::bigint) then
    raise exception 'Kalenderen er endret på en annen enhet. Utkastet ditt er beholdt.' using errcode='40001'; end if;
  if exists(select 1 from jsonb_array_elements(p_deletes) x join public.luke_calendars c on c.id=x->>'id' where c.owner_id<>uid) then
    raise exception 'Du kan ikke slette denne kalenderen.' using errcode='42501'; end if;
  -- Lock changed records in a stable order, and validate every revision before writing.
  perform 1 from public.luke_calendars c where c.id in (
    select x->'document'->>'id' from jsonb_array_elements(p_changes) x union select x->>'id' from jsonb_array_elements(p_deletes) x
  ) order by c.id for update;
  for item in select value from jsonb_array_elements(p_changes) loop
    doc := item->'document'; ident := doc->>'id';
    if ident is null or ident !~ '^[a-zA-Z0-9-]{1,80}$' or coalesce(trim(doc->>'title'),'') = ''
      or length(doc->>'title') > 100 or (doc->>'year')::integer not between 2020 and 2100
      or jsonb_typeof(doc->'doors') <> 'array' or jsonb_array_length(doc->'doors') <> 24 then raise exception 'Ugyldig kalender.'; end if;
    select count(distinct (d->>'day')::integer) into days from jsonb_array_elements(doc->'doors') d where (d->>'day')::integer between 1 and 24;
    if days <> 24 then raise exception 'Kalenderen må ha én luke for hver dag.'; end if;
    select * into row from public.luke_calendars where id = ident;
    if found then
      if not public.luke_can_edit(ident) then raise exception 'Du kan ikke redigere denne kalenderen.' using errcode = '42501'; end if;
      if row.revision <> (item->>'expectedRevision')::bigint or item->>'expectedRevision' is null then
        raise exception 'Kalenderen er endret på en annen enhet. Utkastet ditt er beholdt.' using errcode = '40001'; end if;
    elsif item->>'expectedRevision' is not null then
      raise exception 'Kalenderen er endret eller fjernet på en annen enhet.' using errcode = '40001';
    end if;
    doc := (doc - 'remote' - 'serverAvailableDay' - 'receivedSourceId') || jsonb_build_object('access','owner','demo',false);
    if row.id is not null then
      update public.luke_calendars set document=doc,revision=revision+1,updated_at=now() where id=ident;
    else
      -- A concurrent insert must fail, never overwrite somebody else's row.
      insert into public.luke_calendars(id,owner_id,document) values (ident,uid,doc);
    end if;
    insert into public.luke_updates(calendar_id,owner_id,revision)
      select id,owner_id,revision from public.luke_calendars where id=ident
      on conflict(calendar_id) do update set revision=excluded.revision,updated_at=now();
  end loop;
  for item in select value from jsonb_array_elements(p_deletes) loop
    select * into row from public.luke_calendars where id = item->>'id';
    if found then
      if row.owner_id <> uid then raise exception 'Ingen tilgang.' using errcode='42501'; end if;
      if item->>'expectedRevision' is null or row.revision <> (item->>'expectedRevision')::bigint then raise exception 'Kalenderen er endret på en annen enhet.' using errcode='40001'; end if;
      delete from public.luke_calendars where id=row.id;
    end if;
  end loop;
  delete from public.luke_collaborators where user_id=uid and calendar_id in (select jsonb_array_elements_text(p_unfollow));
  delete from public.luke_members where user_id=uid and calendar_id in (select jsonb_array_elements_text(p_unfollow));
  if (select count(*) from public.luke_calendars where owner_id=uid) > 100 then raise exception 'Du kan ha opptil 100 egne kalendere.'; end if;
  insert into public.luke_profiles(user_id,name,snow) values(uid,left(coalesce(p_preferences->>'name',''),60),coalesce((p_preferences->>'snow')::boolean,true))
    on conflict(user_id) do update set name=excluded.name,snow=excluded.snow;
  return public.get_luke_workspace();
end $$;

grant execute on function public.save_luke_workspace(jsonb,jsonb,jsonb,jsonb) to authenticated;
commit;
