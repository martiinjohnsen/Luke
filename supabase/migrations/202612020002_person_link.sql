-- Deling som lenke også for enkeltperson: en engangslenke som bare én konto kan koble seg til.
-- Gruppelenker virker som før. Lenkeoppføringen i invitasjonene viser om den gjelder enkeltperson eller gruppe.
begin;

alter table public.luke_share_orders drop constraint if exists luke_share_orders_link_valid;
alter table public.luke_share_orders add constraint luke_share_orders_link_valid check (
  link_token is null or (emails is null and status='paid' and link_token ~ '^[a-f0-9]{64}$'));

create or replace function public.create_luke_share_link(p_order_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); o public.luke_share_orders;
begin
  perform 1 from public.luke_calendars c join public.luke_share_orders s on s.calendar_id=c.id
    where s.id=p_order_id and c.owner_id=uid and s.owner_id=uid for update of c;
  if not found then raise exception 'Ingen tilgang til dette kjøpet.' using errcode='42501'; end if;
  select * into o from public.luke_share_orders where id=p_order_id for update;
  if o.status<>'paid' then raise exception 'Bare en betalt deling kan brukes som lenke.' using errcode='42501'; end if;
  if o.livemode is distinct from (select b.livemode from public.luke_billing_config b where singleton) then
    raise exception 'Dette kjøpet gjelder en annen betalingsmodus.' using errcode='42501'; end if;
  if o.emails is not null then raise exception 'Denne delingen er allerede sendt på e-post.' using errcode='42501'; end if;
  if o.link_token is null then
    update public.luke_share_orders set link_token=encode(extensions.gen_random_bytes(32),'hex'),link_active=true where id=o.id returning * into o;
    perform public.luke_invitation_changed(o.calendar_id);
  end if;
  return public.luke_share_order_json(o);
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
    if link.kind='person' and owner<>uid and exists(select 1 from public.luke_link_members l where l.order_id=link.id and l.user_id<>uid) then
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
      'kinds',jsonb_build_array(o.kind),'accepted',true,'hasAccess',true,
      'count',(select count(*)::integer from public.luke_link_members l where l.order_id=o.id)) order by o.created_at),'[]') into links
    from public.luke_share_orders o where o.calendar_id=p_calendar_id and o.owner_id=uid and o.link_token is not null;
  return result||links;
end $$;

notify pgrst,'reload schema';
commit;
