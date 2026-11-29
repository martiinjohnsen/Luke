-- «Kommentar til besvarelsen» på «Velg et tall», «Dagens utfordring», memory og
-- puslespill: door.<konkurranse>.explanation/explanationImage/explanationAudio.
-- Bilder og lyd i kommentaren regnes som lukevedlegg (kontrolleres ved lagring og
-- kan leses av mottakerne når luka er åpen). Eksisterende data er uendret.
begin;

create or replace function public.luke_door_media(c jsonb) returns table(source text,day integer)
language sql immutable set search_path='' as $$
  select v.source,(d->>'day')::integer from jsonb_array_elements(c->'doors') d
  cross join lateral (select d as payload union all select value from jsonb_each(coalesce(d->'extra','{}'))) p
  cross join lateral (
    select p.payload->>'image' source union all
    select p.payload->>'audio' union all
    select p.payload->'scratch'->>'image' union all
    select q->>'explanationImage' from jsonb_array_elements(coalesce(p.payload->'questions','[]')) q union all
    select q->>'explanationAudio' from jsonb_array_elements(coalesce(p.payload->'questions','[]')) q union all
    select card from jsonb_array_elements_text(case when jsonb_typeof(p.payload->'memory'->'cards')='array' then p.payload->'memory'->'cards' else '[]'::jsonb end) card union all
    select p.payload->'puzzle'->>'image' union all
    select p.payload->b->>f from unnest(array['number','challenge','memory','puzzle']) b cross join unnest(array['explanationImage','explanationAudio']) f
      where jsonb_typeof(p.payload->b)='object'
  ) v where v.source like 'luke-media:%'
$$;

revoke all on function public.luke_door_media(jsonb) from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
