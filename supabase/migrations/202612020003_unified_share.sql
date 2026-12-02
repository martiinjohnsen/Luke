-- Én deling, to måter: hvert betalt kjøp kan både sendes på e-post og deles som lenke.
-- * Enkeltperson: den første som tar imot (via lenke eller e-post) får kalenderen; deretter er kjøpet brukt.
--   Fjernes personen, blir kjøpet ledig igjen med en ny lenke.
-- * Fjernede kontoer er blokkert (som før) og kan nå ses og slippes inn igjen av eieren.
begin;

alter table public.luke_share_orders drop constraint if exists luke_share_orders_link_valid;
alter table public.luke_share_orders add constraint luke_share_orders_link_valid check (
  link_token is null or (status='paid' and link_token ~ '^[a-f0-9]{64}$'));

-- Er enkeltperson-kjøpet bak denne batchen allerede tatt i bruk via lenken av en annen konto?
create or replace function public.luke_person_batch_taken(p_batch_id uuid,p_uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.luke_invitation_batches b
    join public.luke_share_orders o on coalesce(o.batch_id,o.id)=b.id
    join public.luke_link_members l on l.order_id=o.id
    where b.id=p_batch_id and b.kind='person' and l.user_id<>p_uid);
$$;

create or replace function public.luke_share_order_json(o public.luke_share_orders) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('id',o.id,'calendarId',o.calendar_id,'kind',o.kind,'amount',o.amount,
    'discountAmount',o.discount_amount,'status',o.status,'sessionId',o.stripe_session_id,
    'emails',o.emails,'message',o.message,'createdAt',o.created_at,
    'linkToken',o.link_token,'linkActive',o.link_active,
    'linkCount',(select count(*)::integer from public.luke_link_members l where l.order_id=o.id),
    'used',o.kind='person' and (exists(select 1 from public.luke_link_members l where l.order_id=o.id)
      or exists(select 1 from public.luke_invitation_recipients r where r.batch_id=coalesce(o.batch_id,o.id) and r.claimed_by is not null)));
$$;

create or replace function public.create_luke_share_link(p_order_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  perform 1 from public.luke_calendars c join public.luke_share_orders s on s.calendar_id=c.id
    where s.id=p_order_id and c.owner_id=uid and s.owner_id=uid for update of c;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders where id=p_order_id for update;
  if o.status<>'paid' or o.removed_at is not null then raise exception 'Bare en betalt deling kan brukes som lenke.' using errcode='42501'; end if;
  if o.livemode is distinct from (select b.livemode from public.luke_billing_config b where singleton) then
    raise exception 'Dette kjøpet gjelder en annen betalingsmodus.' using errcode='42501'; end if;
  if o.link_token is null then
    update public.luke_share_orders set link_token=encode(extensions.gen_random_bytes(32),'hex'),link_active=true where id=o.id returning * into o;
    perform public.luke_invitation_changed(o.calendar_id);
  end if;
  return public.luke_share_order_json(o);
end $$;

create or replace function public.create_luke_paid_invitation(p_order_id uuid,p_emails jsonb,p_message text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders; addresses jsonb; result jsonb;
begin
  perform 1 from public.luke_calendars c join public.luke_share_orders s on s.calendar_id=c.id
    where s.id=p_order_id and c.owner_id=uid and s.owner_id=uid for update of c;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders where id=p_order_id for update;
  if o.status<>'paid' then raise exception 'Delingen må betales først.' using errcode='42501'; end if;
  if o.livemode is distinct from (select b.livemode from public.luke_billing_config b where singleton) then
    raise exception 'Dette kjøpet gjelder en annen betalingsmodus.' using errcode='42501'; end if;
  if o.kind='person' and o.emails is null and exists(select 1 from public.luke_link_members l where l.order_id=o.id) then
    raise exception 'Engangslenken er allerede brukt. Fjern personen først for å dele på nytt.' using errcode='42501'; end if;
  if length(coalesce(p_message,''))>1000 then raise exception 'Hilsenen er for lang.'; end if;
  if jsonb_typeof(p_emails) is distinct from 'array' or jsonb_array_length(p_emails) not between 1 and 50
    or exists(select 1 from jsonb_array_elements(p_emails) e where jsonb_typeof(e)<>'string') then raise exception 'Skriv gyldige e-postadresser.'; end if;
  select jsonb_agg(a order by a) into addresses from (select distinct lower(trim(value)) a from jsonb_array_elements_text(p_emails)) s;
  if o.emails is not null and o.emails<>addresses then
    raise exception 'Dette kjøpet er allerede brukt til andre mottakere. Du kan sende den samme invitasjonen på nytt.' using errcode='42501'; end if;
  result:=public.create_luke_invitation_batch(o.calendar_id,addresses,o.kind,coalesce(o.batch_id,o.id));
  update public.luke_share_orders set emails=addresses,message=trim(coalesce(p_message,'')),batch_id=coalesce(o.batch_id,o.id) where id=o.id;
  return result;
end $$;

-- Et ubrukt kjøp kan fjernes selv om det har en lenke som ingen har brukt.
create or replace function public.remove_luke_share_order(p_order_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  perform 1 from public.luke_calendars c join public.luke_share_orders s on s.calendar_id=c.id
    where s.id=p_order_id and c.owner_id=uid and s.owner_id=uid for update of c;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders where id=p_order_id for update;
  if o.removed_at is not null then return; end if;
  if not (o.status='pending' or (o.status='paid' and o.emails is null
    and not exists(select 1 from public.luke_link_members l where l.order_id=o.id))) then
    raise exception 'Bare et kjøp som ikke er i bruk, kan fjernes. Trekk tilbake invitasjonene først.' using errcode='42501'; end if;
  update public.luke_share_orders set removed_at=now(),emails='[]'::jsonb,link_token=null,link_active=false where id=o.id;
  perform public.luke_invitation_changed(o.calendar_id);
end $$;

create or replace function public.get_luke_invitations(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); result jsonb; links jsonb; blocked jsonb;
begin
  if not exists(select 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid) then
    raise exception 'Bare avsender kan se invitasjonene.' using errcode='42501'; end if;
  with invitations as (
    select email,claimed_by,created_at,'person'::text kind from public.luke_personal_invites where calendar_id=p_calendar_id
    union all
    select r.email,r.claimed_by,b.created_at,b.kind from public.luke_invitation_recipients r join public.luke_invitation_batches b on b.id=r.batch_id where b.calendar_id=p_calendar_id
    union all
    -- Den som tok imot en engangslenke, står som en vanlig enkeltperson-invitasjon.
    select lower(trim(u.email)),l.user_id,l.joined_at,'person' from public.luke_link_members l
      join public.luke_share_orders o on o.id=l.order_id join auth.users u on u.id=l.user_id
      where l.calendar_id=p_calendar_id and o.kind='person' and u.email is not null
  ), grouped as (
    select i.email,min(i.created_at) created_at,jsonb_agg(distinct i.kind) kinds,bool_or(i.claimed_by is not null) accepted,
      bool_or(exists(select 1 from public.luke_members m join auth.users u on u.id=m.user_id where m.calendar_id=p_calendar_id
        and (m.user_id=i.claimed_by or lower(trim(u.email))=i.email))) has_access
    from invitations i group by i.email
  ) select coalesce(jsonb_agg(jsonb_build_object('email',email,'createdAt',created_at,'kinds',kinds,'accepted',accepted,'hasAccess',has_access) order by created_at,email),'[]') into result from grouped;
  select coalesce(jsonb_agg(jsonb_build_object('email','Lenke','link',true,'orderId',o.id,'active',o.link_active,'createdAt',o.created_at,
      'kinds',jsonb_build_array('group'),'accepted',true,'hasAccess',true,
      'count',(select count(*)::integer from public.luke_link_members l where l.order_id=o.id),
      'members',(select coalesce(jsonb_agg(md5(p_calendar_id||':'||l.user_id::text)),'[]') from public.luke_link_members l where l.order_id=o.id)) order by o.created_at),'[]') into links
    from public.luke_share_orders o where o.calendar_id=p_calendar_id and o.owner_id=uid and o.kind='group' and o.link_token is not null
      and o.removed_at is null;
  select coalesce(jsonb_agg(jsonb_build_object('email',r.email,'blocked',true,'kinds','[]'::jsonb,'accepted',false,'hasAccess',false,'createdAt',null,
      'name',(select left(coalesce(nullif(trim(p.name),''),nullif(trim(u.raw_user_meta_data->>'name'),''),''),60) from auth.users u
        left join public.luke_profiles p on p.user_id=u.id where u.id=any(r.user_ids) or lower(trim(u.email))=r.email limit 1)) order by r.email),'[]') into blocked
    from public.luke_invite_revocations r where r.calendar_id=p_calendar_id;
  return result||links||blocked;
end $$;

-- Eier slipper en blokkert konto inn igjen. Personen får ikke tilgang automatisk, men kan bruke lenker og invitasjoner igjen.
create or replace function public.unblock_luke_account(p_calendar_id text,p_email text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user();
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Bare avsender kan endre blokkerte kontoer.' using errcode='42501'; end if;
  delete from public.luke_invite_revocations where calendar_id=p_calendar_id and email=lower(trim(p_email));
  perform public.luke_invitation_changed(p_calendar_id);
end $$;

create or replace function public.rebind_luke_invite(p_token text) returns text
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); account_email text; verified boolean; batch public.luke_invitation_batches;
  recipient public.luke_invitation_recipients; invitation public.luke_personal_invites; owner uuid;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
  select lower(trim(email)),email_confirmed_at is not null into account_email,verified from auth.users where id=uid;
  if not coalesce(verified,false) or account_email is null then raise exception 'Kontoen din må ha en bekreftet e-postadresse.' using errcode='42501'; end if;
  select * into batch from public.luke_invitation_batches where token=p_token;
  if found then
    select owner_id into owner from public.luke_calendars where id=batch.calendar_id for update;
    select * into batch from public.luke_invitation_batches where id=batch.id for update;
    if batch.kind<>'person' then
      raise exception 'En gruppeinvitasjon kan ikke flyttes til en annen konto. Be avsenderen invitere denne e-postadressen.' using errcode='42501'; end if;
    if public.luke_person_batch_taken(batch.id,uid) then
      raise exception 'Invitasjonen er allerede tatt i bruk av en annen konto.' using errcode='42501'; end if;
    if exists(select 1 from public.luke_invite_revocations where calendar_id=batch.calendar_id and (email=account_email or uid=any(user_ids))) then
      raise exception 'Invitasjonen din er trukket tilbake. Be avsenderen om en ny invitasjon.' using errcode='42501'; end if;
    select * into recipient from public.luke_invitation_recipients where batch_id=batch.id for update;
    if not found then raise exception 'Invitasjonen er trukket tilbake.' using errcode='42501'; end if;
    if recipient.claimed_by is not null and recipient.claimed_by<>uid then
      raise exception 'Invitasjonen er allerede tatt i bruk av en annen konto.' using errcode='42501'; end if;
    if recipient.email<>account_email then
      update public.luke_invitation_recipients set email=account_email,claimed_by=uid where batch_id=batch.id and email=recipient.email;
      update public.luke_invitation_batches set original_emails=jsonb_build_array(account_email) where id=batch.id;
      update public.luke_share_orders set emails=jsonb_build_array(account_email) where coalesce(batch_id,id)=batch.id;
    else
      update public.luke_invitation_recipients set claimed_by=uid where batch_id=batch.id;
    end if;
    if owner<>uid then insert into public.luke_members(calendar_id,user_id) values(batch.calendar_id,uid) on conflict do nothing; end if;
    perform public.luke_invitation_changed(batch.calendar_id);
    return batch.calendar_id;
  end if;
  select * into invitation from public.luke_personal_invites where token=p_token;
  if found then
    select owner_id into owner from public.luke_calendars where id=invitation.calendar_id for update;
    select * into invitation from public.luke_personal_invites where token=p_token for update;
    if exists(select 1 from public.luke_invite_revocations where calendar_id=invitation.calendar_id and (email=account_email or uid=any(user_ids))) then
      raise exception 'Invitasjonen din er trukket tilbake. Be avsenderen om en ny invitasjon.' using errcode='42501'; end if;
    if invitation.claimed_by is not null and invitation.claimed_by<>uid then
      raise exception 'Invitasjonen er allerede tatt i bruk av en annen konto.' using errcode='42501'; end if;
    if invitation.email<>account_email then
      delete from public.luke_personal_invites where calendar_id=invitation.calendar_id and email=account_email;
      update public.luke_personal_invites set email=account_email,claimed_by=uid where token=p_token;
    else
      update public.luke_personal_invites set claimed_by=uid where token=p_token;
    end if;
    if owner<>uid then insert into public.luke_members(calendar_id,user_id) values(invitation.calendar_id,uid) on conflict do nothing; end if;
    perform public.luke_invitation_changed(invitation.calendar_id);
    return invitation.calendar_id;
  end if;
  raise exception 'Invitasjonen er ugyldig eller avsluttet.';
end $$;

create or replace function public.accept_luke_invite(p_token text) returns text
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); ident text; owner uuid; invitation public.luke_personal_invites;
  batch public.luke_invitation_batches; recipient public.luke_invitation_recipients; account_email text; verified boolean;
  link public.luke_share_orders;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
  select calendar_id into ident from public.luke_personal_invites where token=p_token
    union all select calendar_id from public.luke_invitation_batches where token=p_token
    union all select calendar_id from public.luke_invites where token=p_token
    union all select calendar_id from public.luke_share_orders where link_token=p_token limit 1;
  if ident is null then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
  select owner_id into owner from public.luke_calendars where id=ident for update;
  select lower(trim(email)),email_confirmed_at is not null into account_email,verified from auth.users where id=uid;
  if exists(select 1 from public.luke_invite_revocations where calendar_id=ident and (email=account_email or uid=any(user_ids))) then
    raise exception 'Invitasjonen din er trukket tilbake. Be avsenderen om en ny invitasjon.' using errcode='42501'; end if;
  select * into link from public.luke_share_orders where link_token=p_token for update;
  if found then
    if not link.link_active or link.status<>'paid' then
      raise exception 'Lenken er ikke aktiv. Be avsenderen slå den på igjen.' using errcode='42501'; end if;
    if not coalesce(verified,false) then raise exception 'Kontoen din må ha en bekreftet e-postadresse.' using errcode='42501'; end if;
    -- Enkeltperson-lenke: engangslenke som bare én konto kan koble seg til.
    if link.kind='person' and owner<>uid and (exists(select 1 from public.luke_link_members l where l.order_id=link.id and l.user_id<>uid)
      or exists(select 1 from public.luke_invitation_recipients r where r.batch_id=coalesce(link.batch_id,link.id) and r.claimed_by is not null and r.claimed_by<>uid)) then
      raise exception 'Denne lenken er allerede brukt. Be avsenderen om en ny lenke.' using errcode='42501'; end if;
    if owner<>uid then
      insert into public.luke_link_members(order_id,calendar_id,user_id) values(link.id,ident,uid) on conflict do nothing;
      insert into public.luke_members(calendar_id,user_id) values(ident,uid) on conflict do nothing;
    end if;
    perform public.luke_invitation_changed(ident);
    return ident;
  end if;
  select * into invitation from public.luke_personal_invites where token=p_token for update;
  if found then
    if not coalesce(verified,false) or account_email is distinct from invitation.email then
      raise exception 'Invitasjonen gjelder en annen e-postadresse. Logg inn med kontoen den ble sendt til.' using errcode='42501'; end if;
    if invitation.claimed_by is not null and invitation.claimed_by<>uid then
      raise exception 'Invitasjonen er allerede knyttet til en annen konto.' using errcode='42501'; end if;
    update public.luke_personal_invites set claimed_by=uid where token=p_token;
  else
    select * into batch from public.luke_invitation_batches where token=p_token and calendar_id=ident for update;
    if found then
      if public.luke_person_batch_taken(batch.id,uid) then
        raise exception 'Invitasjonen er allerede tatt i bruk av en annen konto.' using errcode='42501'; end if;
      select * into recipient from public.luke_invitation_recipients where batch_id=batch.id and email=account_email for update;
      if not found or not coalesce(verified,false) then
        raise exception 'Invitasjonen gjelder en annen e-postadresse, eller er trukket tilbake.' using errcode='42501'; end if;
      if recipient.claimed_by is not null and recipient.claimed_by<>uid then
        raise exception 'Invitasjonen er allerede knyttet til en annen konto.' using errcode='42501'; end if;
      update public.luke_invitation_recipients set claimed_by=uid where batch_id=batch.id and email=account_email;
    else
      perform 1 from public.luke_invites where token=p_token and calendar_id=ident for update;
      if not found then raise exception 'Invitasjonen er ugyldig eller avsluttet.'; end if;
    end if;
  end if;
  if owner<>uid then insert into public.luke_members(calendar_id,user_id) values(ident,uid) on conflict do nothing; end if;
  perform public.luke_invitation_changed(ident);
  return ident;
end $$;

create or replace function public.revoke_luke_invitation(p_calendar_id text,p_email text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); address text:=lower(trim(p_email)); ids uuid[]; o record;
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Bare avsender kan trekke tilbake invitasjoner.' using errcode='42501'; end if;
  if address is null or length(address) not between 3 and 254 then raise exception 'Ugyldig e-postadresse.'; end if;
  select array_agg(distinct id) filter(where id is not null) into ids from (
    select claimed_by id from public.luke_personal_invites where calendar_id=p_calendar_id and email=address
    union all select r.claimed_by from public.luke_invitation_recipients r join public.luke_invitation_batches b on b.id=r.batch_id where b.calendar_id=p_calendar_id and r.email=address
    union all select id from auth.users where lower(trim(email))=address
    union all select unnest(user_ids) from public.luke_invite_revocations where calendar_id=p_calendar_id and email=address
  ) s;
  insert into public.luke_invite_revocations(calendar_id,email,user_ids) values(p_calendar_id,address,coalesce(ids,'{}'))
    on conflict(calendar_id,email) do update set user_ids=excluded.user_ids;
  delete from public.luke_personal_invites where calendar_id=p_calendar_id and email=address;
  delete from public.luke_invitation_recipients r using public.luke_invitation_batches b where r.batch_id=b.id and b.calendar_id=p_calendar_id and r.email=address;
  -- Engangslenker som denne kontoen brukte, får en ny lenke og blir ledige igjen.
  update public.luke_share_orders s set link_token=encode(extensions.gen_random_bytes(32),'hex')
    where s.calendar_id=p_calendar_id and s.kind='person' and s.link_token is not null
      and exists(select 1 from public.luke_link_members l where l.order_id=s.id and l.user_id=any(coalesce(ids,'{}')));
  delete from public.luke_link_members where calendar_id=p_calendar_id and user_id=any(coalesce(ids,'{}'));
  delete from public.luke_members where calendar_id=p_calendar_id and user_id=any(coalesce(ids,'{}'));
  -- Kjøp uten gjenværende mottakere blir ledige igjen (batchen beholdes som gravstein).
  for o in select s.id from public.luke_share_orders s where s.calendar_id=p_calendar_id and s.owner_id=uid and s.emails is not null
    and not exists(select 1 from public.luke_invitation_recipients r where r.batch_id=coalesce(s.batch_id,s.id)) loop
    perform public.luke_release_share_order(o.id);
  end loop;
  perform public.luke_invitation_changed(p_calendar_id);
end $$;

revoke all on function public.luke_person_batch_taken(uuid,uuid),public.unblock_luke_account(text,text) from public,anon,authenticated;
grant execute on function public.unblock_luke_account(text,text) to authenticated;
notify pgrst,'reload schema';
commit;
