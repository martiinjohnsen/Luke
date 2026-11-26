-- Editors share one calendar document. Existing recipients, purchases and progress are retained.
begin;
create table public.luke_collaborator_invites (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  email text not null check(length(email) between 3 and 254),
  token text not null unique default encode(extensions.gen_random_bytes(32),'hex'),
  claimed_by uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(calendar_id,email)
);
create table public.luke_collaborators (
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(calendar_id,user_id)
);
create index on public.luke_collaborators(user_id);
alter table public.luke_collaborator_invites enable row level security;
alter table public.luke_collaborators enable row level security;
revoke all on public.luke_collaborator_invites,public.luke_collaborators from public,anon,authenticated;

create function public.luke_can_edit(p_calendar_id text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.luke_calendars c where c.id=p_calendar_id and
    (c.owner_id=auth.uid() or exists(select 1 from public.luke_collaborators e
      where e.calendar_id=c.id and e.user_id=auth.uid())));
$$;
revoke all on function public.luke_can_edit(text) from public,anon,authenticated;
grant execute on function public.luke_can_edit(text) to authenticated;

create function public.create_luke_collaborator_invite(p_calendar_id text,p_email text) returns text
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); address text:=lower(trim(p_email)); result text; own_email text;
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Bare den opprinnelige eieren kan invitere samarbeidspartnere.' using errcode='42501'; end if;
  if address is null or length(address)>254 or address !~ '^[^[:space:]@,;<>]+@[^[:space:]@,;<>]+\.[^[:space:]@,;<>]+$'
    or split_part(address,'@',2) !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' then
    raise exception 'Skriv én gyldig e-postadresse.'; end if;
  select lower(trim(email)) into own_email from auth.users where id=uid;
  if address=own_email then raise exception 'Du kan ikke invitere deg selv.'; end if;
  if (select count(*) from public.luke_collaborator_invites where calendar_id=p_calendar_id)>=20
    and not exists(select 1 from public.luke_collaborator_invites where calendar_id=p_calendar_id and email=address) then
    raise exception 'Du kan ha opptil 20 samarbeidspartnere.'; end if;
  perform public.luke_allow_invitation(p_calendar_id,address);
  insert into public.luke_collaborator_invites(calendar_id,email) values(p_calendar_id,address)
    on conflict(calendar_id,email) do nothing;
  select token into result from public.luke_collaborator_invites where calendar_id=p_calendar_id and email=address;
  perform public.luke_invitation_changed(p_calendar_id);
  return result;
end $$;

create function public.get_luke_collaborators(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); result jsonb;
begin
  if not exists(select 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid) then
    raise exception 'Bare eieren kan se samarbeidspartnerne.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('email',i.email,'accepted',i.claimed_by is not null,
    'hasAccess',exists(select 1 from public.luke_collaborators e where e.calendar_id=i.calendar_id and e.user_id=i.claimed_by))
    order by i.created_at,i.email),'[]') into result
    from public.luke_collaborator_invites i where i.calendar_id=p_calendar_id;
  return result;
end $$;

create function public.accept_luke_collaborator_invite(p_token text) returns text
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); ident text; owner uuid; invitation public.luke_collaborator_invites;
  account_email text; verified boolean;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
  select calendar_id into ident from public.luke_collaborator_invites where token=p_token;
  if ident is null then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
  select owner_id into owner from public.luke_calendars where id=ident for update;
  select * into invitation from public.luke_collaborator_invites where token=p_token for update;
  if not found then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
  select lower(trim(email)),email_confirmed_at is not null into account_email,verified from auth.users where id=uid;
  if not coalesce(verified,false) or account_email is distinct from invitation.email then
    raise exception 'Invitasjonen gjelder en annen e-postadresse. Logg inn med kontoen den ble sendt til.' using errcode='42501'; end if;
  if invitation.claimed_by is not null and invitation.claimed_by<>uid then
    raise exception 'Invitasjonen er allerede knyttet til en annen konto.' using errcode='42501'; end if;
  if exists(select 1 from public.luke_invite_revocations where calendar_id=ident and (email=account_email or uid=any(user_ids))) then
    raise exception 'Invitasjonen er trukket tilbake.' using errcode='42501'; end if;
  if owner=uid then raise exception 'Du eier allerede kalenderen.'; end if;
  update public.luke_collaborator_invites set claimed_by=uid where token=p_token;
  insert into public.luke_collaborators(calendar_id,user_id) values(ident,uid) on conflict do nothing;
  insert into public.luke_members(calendar_id,user_id) values(ident,uid) on conflict do nothing;
  perform public.luke_invitation_changed(ident);
  return ident;
end $$;

create function public.revoke_luke_collaborator(p_calendar_id text,p_email text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); address text:=lower(trim(p_email)); editor_id uuid;
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Bare eieren kan fjerne samarbeidspartnere.' using errcode='42501'; end if;
  select claimed_by into editor_id from public.luke_collaborator_invites
    where calendar_id=p_calendar_id and email=address for update;
  if not found then raise exception 'Samarbeidspartneren finnes ikke.'; end if;
  delete from public.luke_collaborator_invites where calendar_id=p_calendar_id and email=address;
  if editor_id is not null then
    delete from public.luke_collaborators where calendar_id=p_calendar_id and user_id=editor_id;
    if not exists(select 1 from public.luke_personal_invites where calendar_id=p_calendar_id and claimed_by=editor_id)
      and not exists(select 1 from public.luke_invitation_recipients r join public.luke_invitation_batches b on b.id=r.batch_id
        where b.calendar_id=p_calendar_id and r.claimed_by=editor_id) then
      delete from public.luke_members where calendar_id=p_calendar_id and user_id=editor_id;
    end if;
  end if;
  perform public.luke_invitation_changed(p_calendar_id);
end $$;

revoke all on function public.create_luke_collaborator_invite(text,text),
  public.get_luke_collaborators(text),public.accept_luke_collaborator_invite(text),
  public.revoke_luke_collaborator(text,text) from public,anon,authenticated;
grant execute on function public.create_luke_collaborator_invite(text,text),
  public.get_luke_collaborators(text),public.accept_luke_collaborator_invite(text),
  public.revoke_luke_collaborator(text,text) to authenticated;

-- Keep existing RPC contracts while extending document, media and preview access.
create or replace function public.get_luke_workspace() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.luke_require_user(); cs jsonb; vs jsonb; prefs jsonb; progress jsonb;
begin
  select coalesce(jsonb_agg(c.document || jsonb_build_object('access',case when c.owner_id=uid then 'owner' else 'collaborator' end,'remote',true) order by c.updated_at desc),'[]'),
    coalesce(jsonb_object_agg(c.id,c.revision),'{}') into cs,vs from public.luke_calendars c where c.owner_id = uid or exists(select 1 from public.luke_collaborators e where e.calendar_id=c.id and e.user_id=uid);
  cs := cs || coalesce((select jsonb_agg(public.luke_public_document(c.document,c.id) order by c.updated_at desc)
    from public.luke_members m join public.luke_calendars c on c.id = m.calendar_id
    where m.user_id = uid and c.owner_id <> uid and not exists(select 1 from public.luke_collaborators e where e.calendar_id=c.id and e.user_id=uid)), '[]');
  select jsonb_build_object('name',p.name,'snow',p.snow) into prefs from public.luke_profiles p where p.user_id = uid;
  if prefs is null then
    select jsonb_build_object('name',left(coalesce(u.raw_user_meta_data->>'name',''),60),'snow',true) into prefs from auth.users u where u.id = uid;
  end if;
  select coalesce(jsonb_object_agg(c.id,jsonb_build_object(
    'opened',coalesce(to_jsonb(p.opened),'[]'),
    'answers',coalesce((select jsonb_object_agg(a.question_key,a.response || jsonb_build_object('result',a.result))
      from public.luke_answers a where a.user_id = uid and a.calendar_id = c.id),'{}'))),'{}') into progress
    from public.luke_members m join public.luke_calendars c on c.id = m.calendar_id
    left join public.luke_progress p on p.calendar_id = c.id and p.user_id = uid where m.user_id = uid;
  return jsonb_build_object('data',jsonb_build_object('version',1,'calendars',cs,'preferences',prefs),'versions',vs,'progress',progress);
end $$;

create or replace function public.save_luke_workspace(p_changes jsonb, p_deletes jsonb, p_unfollow jsonb, p_preferences jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.luke_require_user(); item jsonb; doc jsonb; row public.luke_calendars; ident text; days integer;
begin
  if jsonb_typeof(p_changes) <> 'array' or jsonb_typeof(p_deletes) <> 'array' or jsonb_array_length(p_changes) > 100 then
    raise exception 'Ugyldig oppdatering.'; end if;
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

create or replace function public.luke_media_can_read(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.luke_media a join public.luke_calendars c on c.id=a.calendar_id
    where a.path=p_path and not a.deleting and ((public.luke_can_edit(c.id) and (a.scope='door' or exists(
      select 1 from public.luke_greetings g where g.calendar_id=c.id and g.user_id=a.user_id and g.day=a.day
        and (g.image='luke-media:'||a.path or g.audio='luke-media:'||a.path)))) or
      (exists(select 1 from public.luke_members m where m.calendar_id=c.id and m.user_id=auth.uid()) and
       ((a.scope='door' and a.uploaded_at is not null and a.day<=public.luke_available_day((c.document->>'year')::integer) and exists(
         select 1 from public.luke_door_media(c.document) v where v.day=a.day and v.source='luke-media:'||a.path)) or
        (a.scope='reply' and a.user_id=auth.uid())))))
$$;

create or replace function public.luke_media_can_write(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.luke_media a join public.luke_calendars c on c.id=a.calendar_id
    where a.path=p_path and a.user_id=auth.uid() and not a.deleting and
      ((a.scope='door' and public.luke_can_edit(c.id)) or
       (a.scope='reply' and public.luke_can_reply(c.id,a.day))))
$$;

create or replace function public.luke_guard_calendar_media() returns trigger
language plpgsql security definer set search_path='' as $$
declare attachment record; d jsonb; k text; e jsonb; allowed text[];
begin
  for d in select value from jsonb_array_elements(new.document->'doors') loop
    if d ? 'extra' then
      if jsonb_typeof(d->'extra') is distinct from 'object' then raise exception 'Ugyldige innholdsbokser.'; end if;
      for k,e in select * from jsonb_each(d->'extra') loop
        if k !~ '^(giftcard|image|audio|video|link|quiz|activity):[23]$' or jsonb_typeof(e) is distinct from 'object'
          or e ? 'extra' or e->>'day' is distinct from d->>'day' or e->>'kind' is distinct from 'message'
          or e->>'title' is distinct from '' or e->>'body' is distinct from ''
          or e->'contentOrder' is distinct from jsonb_build_array(split_part(k,':',1)) then raise exception 'Opptil tre bokser av hver innholdstype er tillatt.'; end if;
        allowed:=array['day','kind','title','body','contentOrder']||case split_part(k,':',1)
          when 'giftcard' then array['giftCard'] when 'image' then array['image','imageAlt'] when 'audio' then array['audio']
          when 'video' then array['videoUrl'] when 'link' then array['link'] when 'quiz' then array['questions'] when 'activity' then array['activity'] end;
        if exists(select 1 from jsonb_object_keys(e) field where not field=any(allowed)) then raise exception 'Ugyldig innholdsboks.'; end if;
        if e ? 'questions' and (jsonb_typeof(e->'questions') is distinct from 'array' or jsonb_array_length(e->'questions')>32) then raise exception 'For mange spørsmål i quizboksen.'; end if;
      end loop;
    end if;
    if d ? 'contentOrder' then
      if jsonb_typeof(d->'contentOrder') is distinct from 'array' or jsonb_array_length(d->'contentOrder')>22
        or exists(select 1 from jsonb_array_elements_text(d->'contentOrder') id where id !~ '^(giftcard|image|audio|video|link|quiz|activity)(:[23])?$|^effect$'
          or (strpos(id,':')>0 and not coalesce(d->'extra','{}') ? id))
        or (select count(distinct id) from jsonb_array_elements_text(d->'contentOrder') id)<>jsonb_array_length(d->'contentOrder') then raise exception 'Ugyldig rekkefølge på innholdsbokser.'; end if;
    end if;
  end loop;
  perform 1 from public.luke_media where path in (select substring(source from 12) from public.luke_door_media(new.document)) order by path for share;
  for attachment in select * from public.luke_door_media(new.document) loop
    if not exists(select 1 from public.luke_media where path=substring(attachment.source from 12) and calendar_id=new.id
      and day=attachment.day and scope='door' and uploaded_at is not null and not deleting) then
      raise exception 'Vedlegget er ikke tilgjengelig for denne luka. Legg det til på nytt.'; end if;
  end loop;
  return new;
end $$;

create or replace function public.reserve_luke_media(p_calendar_id text,p_day integer,p_scope text,p_mime text,p_bytes integer,p_hash text) returns text
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); owner uuid; ext text; result text;
begin
  select owner_id into owner from public.luke_calendars where id=p_calendar_id;
  if owner is null or p_day not between 1 and 24 or p_scope not in ('door','reply') or
    not ((p_scope='door' and public.luke_can_edit(p_calendar_id)) or (p_scope='reply' and public.luke_can_reply(p_calendar_id,p_day))) then
    raise exception 'Du har ikke tilgang til å laste opp her.' using errcode='42501'; end if;
  if p_bytes is null or p_bytes not between 1 and 8388608 or p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'Filen er ugyldig eller for stor.'; end if;
  ext:=case p_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp'
    when 'audio/mp4' then 'm4a' when 'audio/webm' then 'webm' when 'audio/ogg' then 'ogg'
    when 'audio/mpeg' then 'mp3' when 'audio/wav' then 'wav' end;
  if ext is null then raise exception 'Dette filformatet støttes ikke.'; end if;
  result:=p_calendar_id||'/'||p_scope||'/'||p_day::text||'/'||uid::text||'/'||p_hash||'.'||ext;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,71));
  if not exists(select 1 from public.luke_media where path=result) then
    if (select count(*) from public.luke_media where user_id=uid and created_at>now()-interval '1 day')>=200
      or (select coalesce(sum(bytes),0) from public.luke_media where user_id=uid)+8388608>262144000 then
      raise exception 'Du har nådd opplastingsgrensen. Ta kontakt hvis du trenger mer plass.'; end if;
    insert into public.luke_media(path,calendar_id,user_id,day,scope,mime_type,bytes)
      values(result,p_calendar_id,uid,p_day,p_scope,p_mime,8388608);
  end if;
  if exists(select 1 from public.luke_media where path=result and deleting) then raise exception 'Filen ryddes. Prøv igjen om litt.'; end if;
  return result;
end $$;

create or replace function public.get_luke_greetings() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); result jsonb;
begin
  select coalesce(jsonb_agg(payload order by updated desc),'[]') into result from (
    select jsonb_build_object('calendarId',g.calendar_id,'userId',g.user_id,'day',g.day,
      'name',coalesce(nullif(p.name,''),nullif(u.raw_user_meta_data->>'name',''),'En venn'),
      'body',g.body,'image',g.image,'audio',g.audio,'revision',g.revision,'seenRevision',g.seen_revision,
      'updatedAt',g.updated_at,'owner',public.luke_can_edit(g.calendar_id)) payload,g.updated_at updated
    from public.luke_greetings g left join public.luke_profiles p on p.user_id=g.user_id join auth.users u on u.id=g.user_id
    where (public.luke_can_edit(g.calendar_id) and g.revision>0) or (g.user_id=uid and public.luke_can_reply(g.calendar_id,g.day))
    union all
    select jsonb_build_object('calendarId',p.calendar_id,'userId',uid,'day',d.key::integer,'name','Deg',
      'body',d.value->>'body','image',d.value->'image','audio',d.value->'audio',
      'revision',d.value->'revision','seenRevision',d.value->'seenRevision','updatedAt',d.value->>'updatedAt',
      'owner',true,'previewMode',m.key),(d.value->>'updatedAt')::timestamptz
    from public.luke_preview_progress p join public.luke_calendars c on c.id=p.calendar_id and public.luke_can_edit(c.id)
      cross join lateral jsonb_each(p.greetings) m cross join lateral jsonb_each(m.value) d
    where p.user_id=uid and p.enabled and (d.value->>'revision')::bigint>0
  ) entries;
  return result;
end $$;

create or replace function public.read_luke_greetings(p_calendar_id text,p_seen jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); item jsonb; r public.luke_preview_progress; entry jsonb; mode text; day_key text; seen bigint;
begin
  if not exists(select 1 from public.luke_calendars where id=p_calendar_id and public.luke_can_edit(id)) then raise exception 'Ingen tilgang.' using errcode='42501'; end if;
  if jsonb_typeof(p_seen) is distinct from 'array' or jsonb_array_length(p_seen)>500 then raise exception 'Ugyldig lesebekreftelse.'; end if;
  for item in select value from jsonb_array_elements(p_seen) loop
    mode:=item->>'previewMode';
    if mode is null then
      update public.luke_greetings set seen_revision=greatest(seen_revision,least(revision,(item->>'revision')::bigint))
        where calendar_id=p_calendar_id and user_id=(item->>'userId')::uuid and day=(item->>'day')::integer
          and seen_revision<least(revision,(item->>'revision')::bigint);
    elsif mode in ('test','date') and item->>'userId'=uid::text then
      select * into r from public.luke_preview_progress where calendar_id=p_calendar_id and user_id=uid for update;
      day_key:=item->>'day';entry:=r.greetings#>array[mode,day_key];
      if entry is not null and r.enabled then
        seen:=greatest((entry->>'seenRevision')::bigint,least((entry->>'revision')::bigint,(item->>'revision')::bigint));
        if seen>(entry->>'seenRevision')::bigint then
          update public.luke_preview_progress set greetings=jsonb_set(greetings,array[mode,day_key,'seenRevision'],to_jsonb(seen)),
            revision=revision+1,updated_at=clock_timestamp() where calendar_id=p_calendar_id and user_id=uid;
        end if;
      end if;
    end if;
  end loop;
  return public.get_luke_greetings();
end $$;

create or replace function public.luke_preview(p_calendar_id text,p_action text default 'load',p_payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid := public.luke_require_user(); c jsonb; r public.luke_preview_progress;
  mode text; incoming jsonb; previous jsonb; merged jsonb; opened jsonb; k text; v jsonb; d jsonb; q jsonb; day_num integer; idx integer;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and public.luke_can_edit(id);
  if c is null then raise exception 'Bare eieren kan bruke denne forhåndsvisningen.' using errcode='42501'; end if;
  if p_action is null or p_action not in ('load','enable','merge','import') or p_payload is null
    or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>2400000 then raise exception 'Ugyldig forespørsel.'; end if;
  if p_action<>'load' then
    insert into public.luke_preview_progress(calendar_id,user_id) values(p_calendar_id,uid) on conflict do nothing;
    select * into r from public.luke_preview_progress where calendar_id=p_calendar_id and user_id=uid for update;
    if p_action='enable' then
      if coalesce(jsonb_typeof(p_payload->'enabled'),'')<>'boolean' then raise exception 'Velg om fremdriften skal lagres.'; end if;
      update public.luke_preview_progress set enabled=(p_payload->>'enabled')::boolean where calendar_id=p_calendar_id and user_id=uid;
    else
      if p_action='merge' and not r.enabled then raise exception 'Slå på Lagre fremdrift først.'; end if;
      if p_action='merge' and coalesce(p_payload->>'mode','') not in ('test','date') then raise exception 'Ugyldig prøvemodus.'; end if;
      foreach mode in array array['test','date'] loop
        if p_action='merge' and mode<>p_payload->>'mode' then continue; end if;
        incoming := public.luke_preview_payload(case when p_action='import' then p_payload->mode else p_payload->'progress' end);
        if p_action='merge' then
          -- New answers must refer to existing questions. Imports also retain
          -- historical keys for questions edited since the old trial answer.
          if mode='date' and exists(select 1 from jsonb_array_elements_text(incoming->'opened') a
            where a::integer>public.luke_available_day((c->>'year')::integer)) then
            raise exception 'Luken har ikke åpnet ennå.' using errcode='42501';
          end if;
          for k,v in select * from jsonb_each(incoming->'answers') loop
            day_num := split_part(k,'-',1)::integer; idx := split_part(k,'-',2)::integer;
            if mode='date' and day_num>public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
            select value into d from jsonb_array_elements(c->'doors') where (value->>'day')::integer=day_num;
            q := public.luke_questions(d,c)->idx;
            if q is null then raise exception 'Spørsmålet finnes ikke.'; end if;
            if q->>'type'='text' then
              if not v ? 'text' then raise exception 'Skriv et svar.'; end if;
            else
              if v ? 'text' then raise exception 'Velg et svar.'; end if;
              if exists(select 1 from jsonb_array_elements_text(coalesce(v->'answers',jsonb_build_array(v->'answer'))) a
                where a::integer>=jsonb_array_length(q->'options')) then raise exception 'Ugyldig svaralternativ.'; end if;
            end if;
          end loop;
        end if;
        previous := case when mode='test' then r.test_progress else r.date_progress end;
        select coalesce(jsonb_agg(n order by n),'[]') into opened from (
          select distinct value::integer n from jsonb_array_elements_text((previous->'opened') || (incoming->'opened'))
        ) ds;
        -- Atomic union, with the first stored attempt winning across devices.
        merged := jsonb_build_object('opened',opened,'answers',(incoming->'answers') || (previous->'answers'));
        if mode='test' then r.test_progress := merged; else r.date_progress := merged; end if;
      end loop;
      update public.luke_preview_progress set test_progress=r.test_progress,date_progress=r.date_progress where calendar_id=p_calendar_id and user_id=uid;
    end if;
    update public.luke_preview_progress set revision=revision+1,updated_at=now() where calendar_id=p_calendar_id and user_id=uid;
  end if;
  select * into r from public.luke_preview_progress where calendar_id=p_calendar_id and user_id=uid;
  return jsonb_build_object('initialized',found,'enabled',coalesce(r.enabled,false),'revision',coalesce(r.revision,0),
    'test',coalesce(r.test_progress,'{"opened":[],"answers":{}}'),'date',coalesce(r.date_progress,'{"opened":[],"answers":{}}'));
end $$;

create or replace function public.get_luke_participants(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c public.luke_calendars; m record;
  people jsonb:='[]'; days jsonb; total integer; answered integer; correct integer; unlocked integer;
  lim integer; own boolean; opened jsonb;
begin
  select * into c from public.luke_calendars where id=p_calendar_id;
  own:=public.luke_can_edit(p_calendar_id);
  if c.id is null or not (own or exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid)) then
    raise exception 'Ingen tilgang til kalenderen.' using errcode='42501'; end if;
  lim:=public.luke_available_day((c.document->>'year')::integer);
  for m in select membership.user_id,membership.joined_at,u.email,left(coalesce(nullif(trim(p.name),''),nullif(trim(u.raw_user_meta_data->>'name'),''),'Mottaker'),60) as name
    from public.luke_members membership join auth.users u on u.id=membership.user_id
    left join public.luke_profiles p on p.user_id=membership.user_id
    where membership.calendar_id=p_calendar_id
      and not exists(select 1 from public.luke_collaborators e where e.calendar_id=p_calendar_id and e.user_id=membership.user_id)
    order by membership.joined_at,membership.user_id loop
    with questions as materialized (
      select (d->>'day')::integer as day,public.luke_question_key((d->>'day')::integer,n::integer-1,q) as key
      from jsonb_array_elements(c.document->'doors') d
      cross join lateral jsonb_array_elements(public.luke_questions(d,c.document)) with ordinality t(q,n)
    ), per_day as (
      select q.day,count(*)::integer as total,count(a.question_key)::integer as answered,
        count(*) filter(where coalesce((a.result->>'correct')::boolean,false))::integer as correct
      from questions q left join public.luke_answers a on a.calendar_id=p_calendar_id and a.user_id=m.user_id
        and a.question_key=q.key and q.day<=lim group by q.day
    ) select coalesce(sum(p.total),0),coalesce(sum(p.answered),0),coalesce(sum(p.correct),0),
      coalesce(sum(p.total) filter(where p.day<=lim),0),
      case when own then coalesce(jsonb_agg(jsonb_build_object('day',p.day,'total',p.total,'answered',p.answered,'correct',p.correct,'locked',p.day>lim) order by p.day),'[]') else '[]'::jsonb end
      into total,answered,correct,unlocked,days from per_day p;
    select coalesce(to_jsonb(p.opened),'[]') into opened from public.luke_progress p where p.calendar_id=p_calendar_id and p.user_id=m.user_id;
    opened:=coalesce(opened,'[]');
    people:=people||jsonb_build_array(jsonb_build_object(
      'id',case when own then m.user_id::text else md5(p_calendar_id||':'||m.user_id::text) end,
      'name',m.name,'self',m.user_id=uid,'joinedAt',m.joined_at,'openedCount',jsonb_array_length(opened),
      'opened',case when own then opened else '[]'::jsonb end,
      'summary',jsonb_build_object('total',total,'answered',answered,'correct',correct,'unlocked',unlocked,'days',days)) || case when own then jsonb_build_object('email',m.email) else '{}'::jsonb end);
  end loop;
  return jsonb_build_object('owner',own,'available',lim,'participants',people);
end $$;

create or replace function public.luke_preview_greeting(p_calendar_id text,p_mode text,p_day integer,p_action text,p_payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); r public.luke_preview_progress; c jsonb; entries jsonb; item jsonb;
  body text; image text; audio text; rev bigint; claimed boolean;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and public.luke_can_edit(id);
  if c is null then raise exception 'Bare eieren kan teste hilsener her.' using errcode='42501'; end if;
  if p_mode is null or p_mode not in ('test','date') or p_day is null or p_day not between 1 and 24
    or p_action is null or p_action not in ('claim','save') or p_payload is null
    or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>25000 then raise exception 'Ugyldig prøvehilsen.'; end if;
  select * into r from public.luke_preview_progress where calendar_id=p_calendar_id and user_id=uid for update;
  if not found or not r.enabled then raise exception 'Slå på Lagre fremdrift for å lagre prøvehilsenen.' using errcode='42501'; end if;
  if not ((case when p_mode='test' then r.test_progress else r.date_progress end)->'opened' @> jsonb_build_array(p_day))
    or (p_mode='date' and p_day>public.luke_available_day((c->>'year')::integer)) then
    raise exception 'Åpne luka i forhåndsvisningen først.' using errcode='42501'; end if;
  entries:=coalesce(r.greetings->p_mode,'{}');item:=entries->p_day::text;claimed:=item is null;
  if p_action='claim' and not claimed then return 'false'; end if;
  item:=coalesce(item,jsonb_build_object('body','','image',null,'audio',null,'revision',0,'seenRevision',0,'updatedAt',clock_timestamp()));
  if p_action='save' then
    if jsonb_typeof(p_payload->'body') is distinct from 'string'
      or coalesce(jsonb_typeof(p_payload->'image'),'null') not in ('string','null')
      or coalesce(jsonb_typeof(p_payload->'audio'),'null') not in ('string','null')
      or jsonb_typeof(p_payload->'revision') is distinct from 'number' or p_payload->>'revision' !~ '^[0-9]{1,15}$' then
      raise exception 'Ugyldig prøvehilsen.'; end if;
    body:=trim(p_payload->>'body');image:=p_payload->>'image';audio:=p_payload->>'audio';rev:=(p_payload->>'revision')::bigint;
    if length(body)>3000 or (body='' and image is null and audio is null) then raise exception 'Skriv en hilsen, eller legg til bilde eller lyd.'; end if;
    if (item->>'revision')::bigint<>rev then raise exception 'Prøvehilsenen er endret på en annen enhet. Hent den nyeste versjonen før du lagrer.' using errcode='40001'; end if;
    -- Trial files use the owner's private door uploads. They are never attached
    -- to the calendar document, so membership cannot grant download access.
    perform 1 from public.luke_media where 'luke-media:'||path in (image,audio) order by path for share;
    if (image is not null and not exists(select 1 from public.luke_media where 'luke-media:'||path=image and calendar_id=p_calendar_id and day=p_day and scope='door' and user_id=uid and uploaded_at is not null and not deleting and mime_type like 'image/%'))
      or (audio is not null and not exists(select 1 from public.luke_media where 'luke-media:'||path=audio and calendar_id=p_calendar_id and day=p_day and scope='door' and user_id=uid and uploaded_at is not null and not deleting and mime_type like 'audio/%')) then
      raise exception 'Vedlegget tilhører ikke denne prøvehilsenen.' using errcode='42501'; end if;
    if item->>'body'=body and item->>'image' is not distinct from image and item->>'audio' is not distinct from audio then return public.get_luke_greetings(); end if;
    item:=item||jsonb_build_object('body',body,'image',image,'audio',audio,'revision',rev+1,'updatedAt',clock_timestamp());
  end if;
  update public.luke_preview_progress set greetings=greetings||jsonb_build_object(p_mode,entries||jsonb_build_object(p_day::text,item)),
    revision=revision+1,updated_at=clock_timestamp() where calendar_id=p_calendar_id and user_id=uid;
  if p_action='claim' then return to_jsonb(claimed); end if;
  return public.get_luke_greetings();
end $$;

drop policy if exists own_preview on public.luke_preview_progress;
create policy own_preview on public.luke_preview_progress for select to authenticated using (
  user_id=(select auth.uid()) and public.luke_can_edit(calendar_id)
);
drop policy if exists luke_private_greetings on public.luke_greetings;
create policy luke_private_greetings on public.luke_greetings for select to authenticated using (
  public.luke_can_edit(calendar_id) or (user_id=auth.uid() and public.luke_can_reply(calendar_id,day))
);

-- Realtime remains available even when an editor is not also a recipient.
drop policy if exists visible_updates on public.luke_updates;
create policy visible_updates on public.luke_updates for select to authenticated using (
  owner_id=(select auth.uid()) or exists(select 1 from public.luke_members m
    where m.calendar_id=luke_updates.calendar_id and m.user_id=(select auth.uid()))
  or exists(select 1 from public.luke_collaborators e
    where e.calendar_id=luke_updates.calendar_id and e.user_id=(select auth.uid()))
);

-- A collaboration invitation is not an invitation to open future doors.
create or replace function public.stop_luke_sharing(p_calendar_id text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Ingen tilgang.' using errcode='42501'; end if;
  delete from public.luke_collaborator_invites where calendar_id=p_calendar_id;
  delete from public.luke_collaborators where calendar_id=p_calendar_id;
  delete from public.luke_invitation_batches where calendar_id=p_calendar_id;
  delete from public.luke_personal_invites where calendar_id=p_calendar_id;
  delete from public.luke_invites where calendar_id=p_calendar_id;
  delete from public.luke_members where calendar_id=p_calendar_id;
  perform public.luke_invitation_changed(p_calendar_id);
end $$;

notify pgrst,'reload schema';
commit;
