-- Fleksible invitasjoner:
-- * En mottaker som er logget inn med en annen konto enn e-posten invitasjonen ble
--   sendt til, kan koble en ubrukt enkeltperson-invitasjon til sin egen konto.
-- * Eier kan endre e-posten på et enkeltperson-kjøp; den gamle adressen trekkes
--   tilbake og mister tilgangen.
-- * Når alle mottakerne på et kjøp er fjernet, blir kjøpet ledig til ny deling.
-- * Et gruppekjøp kan brukes som lenke som alle kan koble en konto til. Lenken
--   kan slås av (de som er med beholder tilgangen) eller fjernes (alle som kom
--   inn via lenken fjernes, og kjøpet blir ledig igjen).
-- Eksisterende invitasjoner, tokens, kjøp og fremdrift beholdes.
begin;

alter table public.luke_share_orders
  add column if not exists batch_id uuid,
  add column if not exists link_token text unique,
  add column if not exists link_active boolean not null default false;
alter table public.luke_share_orders drop constraint if exists luke_share_orders_link_valid;
alter table public.luke_share_orders add constraint luke_share_orders_link_valid check (
  link_token is null or (kind='group' and emails is null and status='paid' and link_token ~ '^[a-f0-9]{64}$'));

create table if not exists public.luke_link_members (
  order_id uuid not null references public.luke_share_orders(id) on delete cascade,
  calendar_id text not null references public.luke_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(order_id,user_id)
);
alter table public.luke_link_members enable row level security;
revoke all on public.luke_link_members from public,anon,authenticated;

create or replace function public.luke_share_order_json(o public.luke_share_orders) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('id',o.id,'calendarId',o.calendar_id,'kind',o.kind,'amount',o.amount,
    'discountAmount',o.discount_amount,'status',o.status,'sessionId',o.stripe_session_id,
    'emails',o.emails,'message',o.message,'createdAt',o.created_at,
    'linkToken',o.link_token,'linkActive',o.link_active,
    'linkCount',(select count(*)::integer from public.luke_link_members l where l.order_id=o.id));
$$;

-- Gjør et kjøp ledig igjen: ny batch-ID, ingen mottakere, ingen lenke.
create or replace function public.luke_release_share_order(p_order_id uuid) returns void
language sql security definer set search_path='' as $$
  update public.luke_share_orders set emails=null,message='',batch_id=gen_random_uuid(),link_token=null,link_active=false
    where id=p_order_id;
$$;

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
  if o.link_token is not null then raise exception 'Denne delingen brukes allerede som lenke.' using errcode='42501'; end if;
  if length(coalesce(p_message,''))>1000 then raise exception 'Hilsenen er for lang.'; end if;
  if jsonb_typeof(p_emails) is distinct from 'array' or jsonb_array_length(p_emails) not between 1 and 50
    or exists(select 1 from jsonb_array_elements(p_emails) e where jsonb_typeof(e)<>'string') then raise exception 'Skriv gyldige e-postadresser.'; end if;
  select jsonb_agg(a order by a) into addresses from (select distinct lower(trim(value)) a from jsonb_array_elements_text(p_emails)) s;
  if o.emails is not null and o.emails<>addresses then
    raise exception 'Dette kjøpet er allerede brukt til andre mottakere. Du kan sende den samme invitasjonen på nytt.' using errcode='42501'; end if;
  -- Batch-ID-en gjør gjentatte forsøk idempotente; et frigitt kjøp får en ny.
  result:=public.create_luke_invitation_batch(o.calendar_id,addresses,o.kind,coalesce(o.batch_id,o.id));
  update public.luke_share_orders set emails=addresses,message=trim(coalesce(p_message,'')),batch_id=coalesce(o.batch_id,o.id) where id=o.id;
  return result;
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
  delete from public.luke_link_members where calendar_id=p_calendar_id and user_id=any(coalesce(ids,'{}'));
  delete from public.luke_members where calendar_id=p_calendar_id and user_id=any(coalesce(ids,'{}'));
  -- Kjøp uten gjenværende mottakere blir ledige igjen (batchen beholdes som gravstein).
  for o in select s.id from public.luke_share_orders s where s.calendar_id=p_calendar_id and s.owner_id=uid and s.emails is not null
    and not exists(select 1 from public.luke_invitation_recipients r where r.batch_id=coalesce(s.batch_id,s.id)) loop
    perform public.luke_release_share_order(o.id);
  end loop;
  perform public.luke_invitation_changed(p_calendar_id);
end $$;

-- Eier endrer e-posten på et enkeltperson-kjøp. Den gamle adressen trekkes tilbake.
create or replace function public.change_luke_share_email(p_order_id uuid,p_email text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders; address text:=lower(trim(p_email)); old text; message text;
begin
  select * into o from public.luke_share_orders where id=p_order_id and owner_id=uid;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  if o.kind<>'person' or o.status<>'paid' or o.emails is null or jsonb_array_length(o.emails)<>1 then
    raise exception 'Bare en sendt enkeltperson-deling kan få ny e-postadresse.'; end if;
  if address is null or length(address)>254 or address !~ '^[^[:space:]@,;<>]+@[^[:space:]@,;<>]+\.[^[:space:]@,;<>]+$'
    or split_part(address,'@',2) !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' then
    raise exception 'Skriv én gyldig e-postadresse.'; end if;
  old:=o.emails->>0; message:=o.message;
  if old=address then raise exception 'Dette er allerede e-postadressen på delingen.'; end if;
  perform public.revoke_luke_invitation(o.calendar_id,old);
  return public.create_luke_paid_invitation(o.id,jsonb_build_array(address),message);
end $$;

-- Mottaker kobler en ubrukt enkeltperson-invitasjon til kontoen sin.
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

-- Gruppekjøp som lenke.
create or replace function public.create_luke_share_link(p_order_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  perform 1 from public.luke_calendars c join public.luke_share_orders s on s.calendar_id=c.id
    where s.id=p_order_id and c.owner_id=uid and s.owner_id=uid for update of c;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders where id=p_order_id for update;
  if o.status<>'paid' or o.kind<>'group' then raise exception 'Bare en betalt gruppedeling kan brukes som lenke.' using errcode='42501'; end if;
  if o.livemode is distinct from (select b.livemode from public.luke_billing_config b where singleton) then
    raise exception 'Dette kjøpet gjelder en annen betalingsmodus.' using errcode='42501'; end if;
  if o.emails is not null then raise exception 'Denne delingen er allerede sendt på e-post.' using errcode='42501'; end if;
  if o.link_token is null then
    update public.luke_share_orders set link_token=encode(extensions.gen_random_bytes(32),'hex'),link_active=true where id=o.id returning * into o;
    perform public.luke_invitation_changed(o.calendar_id);
  end if;
  return public.luke_share_order_json(o);
end $$;

create or replace function public.set_luke_share_link_active(p_order_id uuid,p_active boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  if p_active is null then raise exception 'Velg om lenken skal være aktiv.'; end if;
  update public.luke_share_orders set link_active=p_active where id=p_order_id and owner_id=uid and link_token is not null returning * into o;
  if not found then raise exception 'Fant ikke lenken.' using errcode='42501'; end if;
  perform public.luke_invitation_changed(o.calendar_id);
  return public.luke_share_order_json(o);
end $$;

-- Fjerner lenken: alle som kom inn via den mister tilgangen (med mindre de også har en egen invitasjon), og kjøpet blir ledig.
create or replace function public.revoke_luke_share_link(p_order_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  select * into o from public.luke_share_orders where id=p_order_id and owner_id=uid;
  if not found or o.link_token is null then raise exception 'Fant ikke lenken.' using errcode='42501'; end if;
  perform 1 from public.luke_calendars where id=o.calendar_id and owner_id=uid for update;
  delete from public.luke_members m using public.luke_link_members l
    where l.order_id=o.id and m.calendar_id=o.calendar_id and m.user_id=l.user_id
      and not exists(select 1 from public.luke_link_members x where x.calendar_id=o.calendar_id and x.user_id=l.user_id and x.order_id<>o.id)
      and not exists(select 1 from public.luke_personal_invites p where p.calendar_id=o.calendar_id and p.claimed_by=l.user_id)
      and not exists(select 1 from public.luke_invitation_recipients r join public.luke_invitation_batches b on b.id=r.batch_id
        where b.calendar_id=o.calendar_id and r.claimed_by=l.user_id);
  delete from public.luke_link_members where order_id=o.id;
  perform public.luke_release_share_order(o.id);
  perform public.luke_invitation_changed(o.calendar_id);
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

create or replace function public.get_luke_invitations(p_calendar_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); result jsonb; links jsonb;
begin
  if not exists(select 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid) then
    raise exception 'Bare avsender kan se invitasjonene.' using errcode='42501'; end if;
  with invitations as (
    select email,claimed_by,created_at,'person'::text kind from public.luke_personal_invites where calendar_id=p_calendar_id
    union all
    select r.email,r.claimed_by,b.created_at,b.kind from public.luke_invitation_recipients r join public.luke_invitation_batches b on b.id=r.batch_id where b.calendar_id=p_calendar_id
  ), grouped as (
    select i.email,min(i.created_at) created_at,jsonb_agg(distinct i.kind) kinds,bool_or(i.claimed_by is not null) accepted,
      bool_or(exists(select 1 from public.luke_members m join auth.users u on u.id=m.user_id where m.calendar_id=p_calendar_id
        and (m.user_id=i.claimed_by or lower(trim(u.email))=i.email))) has_access
    from invitations i group by i.email
  ) select coalesce(jsonb_agg(jsonb_build_object('email',email,'createdAt',created_at,'kinds',kinds,'accepted',accepted,'hasAccess',has_access) order by created_at,email),'[]') into result from grouped;
  select coalesce(jsonb_agg(jsonb_build_object('email','Lenke','link',true,'orderId',o.id,'active',o.link_active,'createdAt',o.created_at,
      'kinds',jsonb_build_array('group'),'accepted',true,'hasAccess',true,
      'count',(select count(*)::integer from public.luke_link_members l where l.order_id=o.id)) order by o.created_at),'[]') into links
    from public.luke_share_orders o where o.calendar_id=p_calendar_id and o.owner_id=uid and o.link_token is not null;
  return result||links;
end $$;

create or replace function public.stop_luke_sharing(p_calendar_id text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o record;
begin
  perform 1 from public.luke_calendars where id=p_calendar_id and owner_id=uid for update;
  if not found then raise exception 'Ingen tilgang.' using errcode='42501'; end if;
  delete from public.luke_collaborator_invites where calendar_id=p_calendar_id;
  delete from public.luke_collaborators where calendar_id=p_calendar_id;
  delete from public.luke_invitation_batches where calendar_id=p_calendar_id;
  delete from public.luke_personal_invites where calendar_id=p_calendar_id;
  delete from public.luke_invites where calendar_id=p_calendar_id;
  delete from public.luke_link_members where calendar_id=p_calendar_id;
  delete from public.luke_members where calendar_id=p_calendar_id;
  -- Kjøpene blir ledige igjen, slik at kalenderen kan deles på nytt uten å betale.
  for o in select id from public.luke_share_orders where calendar_id=p_calendar_id and owner_id=uid and status='paid'
    and (emails is not null or link_token is not null) loop
    perform public.luke_release_share_order(o.id);
  end loop;
  perform public.luke_invitation_changed(p_calendar_id);
end $$;

revoke all on function public.luke_release_share_order(uuid),public.luke_share_order_json(public.luke_share_orders),
  public.change_luke_share_email(uuid,text),public.rebind_luke_invite(text),public.create_luke_share_link(uuid),
  public.set_luke_share_link_active(uuid,boolean),public.revoke_luke_share_link(uuid),
  public.create_luke_paid_invitation(uuid,jsonb,text),public.revoke_luke_invitation(text,text),
  public.accept_luke_invite(text),public.get_luke_invitations(text),public.stop_luke_sharing(text) from public,anon,authenticated;
grant execute on function public.change_luke_share_email(uuid,text),public.rebind_luke_invite(text),public.create_luke_share_link(uuid),
  public.set_luke_share_link_active(uuid,boolean),public.revoke_luke_share_link(uuid),
  public.create_luke_paid_invitation(uuid,jsonb,text),public.revoke_luke_invitation(text,text),
  public.accept_luke_invite(text),public.get_luke_invitations(text),public.stop_luke_sharing(text) to authenticated;
notify pgrst,'reload schema';
commit;
