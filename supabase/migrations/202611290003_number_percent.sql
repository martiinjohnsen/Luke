-- «Velg et tall»: poeng = 100 minus andelen (i prosent) som valgte samme tall.
-- Har alle så langt valgt samme tall, deles 100 på antallet (alene 100, to 50 …).
-- Dagens utfordring kan ikke endres etter innsending.
begin;

create or replace function public.luke_entry_points(d jsonb,e public.luke_entries) returns numeric
language sql stable security definer set search_path='' as $$
  select case e.block
    when 'number' then (select case when t.same=0 or t.total=0 then 0 when t.same=t.total then round(100.0/t.same) else round(100-t.same*100.0/t.total) end
      from (select count(*) filter(where o.value->'number'=e.value->'number') same,count(*) total from public.luke_entries o
        where o.calendar_id=e.calendar_id and o.day=e.day and o.block='number') t)
    when 'memory' then case when e.seconds is null then 0 else round(3*(1+greatest(0,coalesce((d->'memory'->>'timeLimit')::numeric,120)-e.seconds)
      /coalesce((d->'memory'->>'timeLimit')::numeric,120)),2) end
    when 'puzzle' then case when e.seconds is null then 0 else round(3*(1+greatest(0,coalesce((d->'puzzle'->>'timeLimit')::numeric,120)-e.seconds)
      /coalesce((d->'puzzle'->>'timeLimit')::numeric,120)),2) end
    else 0 end
$$;

create or replace function public.submit_luke_entry(p_calendar_id text,p_day integer,p_block text,p_value jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=public.luke_require_user(); c jsonb; d jsonb; started timestamptz; elapsed numeric; time_limit integer;
  body text; image text; audio text;
begin
  select document into c from public.luke_calendars where id=p_calendar_id and exists(select 1 from public.luke_members where calendar_id=p_calendar_id and user_id=uid);
  if c is null then raise exception 'Kalenderen er ikke tilgjengelig.' using errcode='42501'; end if;
  if p_day is null or p_day not between 1 and public.luke_available_day((c->>'year')::integer) then raise exception 'Luken har ikke åpnet ennå.' using errcode='42501'; end if;
  d:=public.luke_door_at(c,p_day);
  if p_block not in ('number','challenge','memory','puzzle') or jsonb_typeof(d->p_block)<>'object' then raise exception 'Fant ikke konkurransen.'; end if;
  if jsonb_typeof(p_value) is distinct from 'object' then raise exception 'Ugyldig innsending.'; end if;
  if p_block='number' then
    if p_value->>'number' !~ '^[1-5]$' then raise exception 'Velg et tall fra 1 til 5.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'number',jsonb_build_object('number',(p_value->>'number')::integer))
      on conflict do nothing;
  elsif p_block='challenge' then
    body:=left(coalesce(trim(p_value->>'text'),''),3000);
    image:=nullif(p_value->>'image',''); audio:=nullif(p_value->>'audio','');
    if body='' and image is null and audio is null then raise exception 'Skriv noe, eller legg ved et bilde eller en lyd.'; end if;
    if (image is not null and not exists(select 1 from public.luke_media m where 'luke-media:'||m.path=image and m.calendar_id=p_calendar_id
        and m.user_id=uid and m.day=p_day and m.scope='reply' and m.uploaded_at is not null and not m.deleting and m.mime_type like 'image/%'))
      or (audio is not null and not exists(select 1 from public.luke_media m where 'luke-media:'||m.path=audio and m.calendar_id=p_calendar_id
        and m.user_id=uid and m.day=p_day and m.scope='reply' and m.uploaded_at is not null and not m.deleting and m.mime_type like 'audio/%')) then
      raise exception 'Vedlegget er ikke tilgjengelig. Legg det til på nytt.'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value) values(p_calendar_id,uid,p_day,'challenge',
      jsonb_build_object('text',body,'image',image,'audio',audio))
      on conflict do nothing;
  else
    time_limit:=coalesce((d->p_block->>'timeLimit')::integer,120);
    select s.started_at into started from public.luke_timed_starts s where s.calendar_id=p_calendar_id and s.user_id=uid and s.day=p_day and s.grp='game:'||p_block;
    if started is null then raise exception 'Start spillet før du sender inn.' using errcode='42501'; end if;
    elapsed:=round(extract(epoch from (clock_timestamp()-started))::numeric,3);
    if not exists(select 1 from public.luke_entries e where e.calendar_id=p_calendar_id and e.user_id=uid and e.day=p_day and e.block=p_block)
      and elapsed>time_limit+3 then raise exception 'Tiden er ute.' using errcode='42501'; end if;
    insert into public.luke_entries(calendar_id,user_id,day,block,value,seconds) values(p_calendar_id,uid,p_day,p_block,'{}',least(elapsed,time_limit))
      on conflict do nothing;
  end if;
  return public.luke_entry_state(p_calendar_id,p_day,uid);
end $$;

revoke all on function public.luke_entry_points(jsonb,public.luke_entries),public.submit_luke_entry(text,integer,text,jsonb) from public,anon,authenticated;
grant execute on function public.submit_luke_entry(text,integer,text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
