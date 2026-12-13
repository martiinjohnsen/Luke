-- Last: én full poengberegning tar flere sekunder. Før beregnet eieren alt ferskt ved hvert kall, og når mellomlagringen
-- var tom (etter nullstilling eller migrering), regnet alle samtidige kall på nytt. Da gikk kall over tidsgrensen, og
-- deltakerne fikk «får ikke kontakt med serveren». Nå: eieren har egen mellomlagring (15 s), deltakerne 60 s; bare ett kall
-- regner om gangen (de andre får forrige svar, eller venter på det ene kallet når ingenting er lagret ennå).
begin;
create table if not exists public.luke_owner_score_cache (
  calendar_id text primary key references public.luke_calendars(id) on delete cascade,
  computed_at timestamptz not null,
  data jsonb not null
);
alter table public.luke_owner_score_cache enable row level security;
revoke all on public.luke_owner_score_cache from public,anon,authenticated;

create or replace function public.luke_scores_cached(p_calendar_id text)
returns table(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean)
language plpgsql volatile security definer set search_path='' as $$
declare owner boolean:=public.luke_can_edit(p_calendar_id); at timestamptz; cached jsonb; fresh jsonb;
  ttl numeric:=coalesce(nullif(current_setting('luke.score_cache_seconds',true),'')::numeric,60);
  lock bigint:=hashtext((case when public.luke_can_edit(p_calendar_id) then 'luke_owner_scores:' else 'luke_scores:' end)||p_calendar_id);
begin
  -- Eieren (og medhjelpere) ser poengene i utfordringen før dagen er over: egen mellomlagring, kortere tid.
  if owner and ttl>0 then ttl:=least(ttl,15); end if;
  if ttl>0 then
    if owner then select c.computed_at,c.data into at,cached from public.luke_owner_score_cache c where c.calendar_id=p_calendar_id;
    else select c.computed_at,c.data into at,cached from public.luke_score_cache c where c.calendar_id=p_calendar_id; end if;
    if cached is not null and (at>clock_timestamp()-make_interval(secs=>ttl::float8) or not pg_try_advisory_xact_lock(lock)) then
      return query select x.* from jsonb_to_recordset(cached) x(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean);
      return;
    end if;
    if cached is null then
      -- Ingenting lagret: bare ett kall regner, de andre venter på det og bruker svaret.
      perform pg_advisory_xact_lock(lock);
      if owner then select c.computed_at,c.data into at,cached from public.luke_owner_score_cache c where c.calendar_id=p_calendar_id;
      else select c.computed_at,c.data into at,cached from public.luke_score_cache c where c.calendar_id=p_calendar_id; end if;
      if cached is not null then
        return query select x.* from jsonb_to_recordset(cached) x(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean);
        return;
      end if;
    end if;
  end if;
  select coalesce(jsonb_agg(to_jsonb(s)),'[]') into fresh from public.luke_scores(p_calendar_id) s;
  if ttl>0 then
    if owner then
      insert into public.luke_owner_score_cache(calendar_id,computed_at,data) values(p_calendar_id,clock_timestamp(),fresh)
        on conflict (calendar_id) do update set computed_at=excluded.computed_at,data=excluded.data;
    else
      insert into public.luke_score_cache(calendar_id,computed_at,data) values(p_calendar_id,clock_timestamp(),fresh)
        on conflict (calendar_id) do update set computed_at=excluded.computed_at,data=excluded.data;
    end if;
  end if;
  return query select x.* from jsonb_to_recordset(fresh) x(user_id uuid,day integer,block text,points integer,done boolean,failed boolean,seconds numeric,provisional boolean);
end $$;
revoke all on function public.luke_scores_cached(text) from public,anon,authenticated;
-- Der poengene tømmes (utfordringspoeng, nullstilling, nøkler som flyttes), tømmes eierens mellomlagring også.
create or replace function public.luke_clear_owner_scores() returns trigger language plpgsql security definer set search_path='' as $$
begin delete from public.luke_owner_score_cache; return null; end $$;
drop trigger if exists luke_clear_owner_scores on public.luke_score_cache;
create trigger luke_clear_owner_scores after delete on public.luke_score_cache for each statement execute function public.luke_clear_owner_scores();
revoke all on function public.luke_clear_owner_scores() from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
