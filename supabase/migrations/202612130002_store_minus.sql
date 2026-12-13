-- Nissens lager: avsenderen kan gi minuspoeng når de to til sammen tar mer enn 100 % (minusScore, 0–100; 0 = ingen får noe som før).
begin;
create or replace function public.luke_duel_points(p_block text,p_max integer,p_mine text,p_other text,p_minus integer) returns integer
language sql immutable set search_path='' as $$
  select case when p_block='store' and p_mine is not null and p_other is not null and p_mine::integer+p_other::integer>100 then -greatest(0,coalesce(p_minus,0))
    else public.luke_duel_points(p_block,p_max,p_mine,p_other) end
$$;
revoke all on function public.luke_duel_points(text,integer,text,text,integer) from public,anon,authenticated;

do $$
declare def text;
  old text:=$a$public.luke_duel_points(b.block,public.luke_score_setting(doors.d->b.block->>'maxScore',100),s.choice,s.other)$a$;
  new text:=$a$public.luke_duel_points(b.block,public.luke_score_setting(doors.d->b.block->>'maxScore',100),s.choice,s.other,case when b.block='store' then public.luke_score_setting(doors.d->b.block->>'minusScore',0) else 0 end)$a$;
begin
  def:=pg_get_functiondef('public.luke_score_rows(text,integer)'::regprocedure);
  if position(old in def)=0 then raise exception 'luke_score_rows har endret seg; oppdater migreringen.'; end if;
  execute replace(def,old,new);
  def:=pg_get_functiondef('public.get_luke_owner_live(text,integer)'::regprocedure);
  old:='public.luke_duel_points(b,mx,s.choice,s.other)';
  if position(old in def)=0 then raise exception 'get_luke_owner_live har endret seg; oppdater migreringen.'; end if;
  execute replace(def,old,$a$public.luke_duel_points(b,mx,s.choice,s.other,case when b='store' then public.luke_score_setting(d->b->>'minusScore',0) else 0 end)$a$);
end $$;

delete from public.luke_score_cache;
notify pgrst,'reload schema';
commit;
