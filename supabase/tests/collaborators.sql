begin;
insert into auth.users(id,email) values
  ('26000000-0000-4000-8000-000000000001','owner-collab@example.invalid'),
  ('26000000-0000-4000-8000-000000000002','editor-collab@example.invalid'),
  ('26000000-0000-4000-8000-000000000003','outsider-collab@example.invalid'),
  ('26000000-0000-4000-8000-000000000004','recipient-collab@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values(
  'collab-calendar','26000000-0000-4000-8000-000000000001',
  jsonb_build_object('id','collab-calendar','title','Sammen','year',2026,'doors',
    (select jsonb_agg(jsonb_build_object('day',day,'kind','message','title','','body','') order by day)
      from generate_series(1,24) day))
);
insert into public.luke_members(calendar_id,user_id) values('collab-calendar','26000000-0000-4000-8000-000000000004');
create temporary table collab_token(token text);
grant all on collab_token to authenticated;
set local role anon;
do $$ begin
  assert not has_function_privilege('anon','public.create_luke_collaborator_invite(text,text)','EXECUTE');
  assert not has_table_privilege('anon','public.luke_collaborators','SELECT');
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000003',true);
do $$ begin
  assert not public.luke_can_edit('collab-calendar');
  begin perform public.create_luke_collaborator_invite('collab-calendar','editor-collab@example.invalid');
    raise exception 'Outsider invited editor';
  exception when insufficient_privilege then null; end;
  begin perform public.get_luke_collaborators('collab-calendar');
    raise exception 'Outsider saw editor emails';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000001',true);
insert into collab_token select public.create_luke_collaborator_invite('collab-calendar','editor-collab@example.invalid');
do $$ begin
  assert (select token from collab_token)=public.create_luke_collaborator_invite('collab-calendar','editor-collab@example.invalid');
  assert jsonb_array_length(public.get_luke_collaborators('collab-calendar'))=1;
end $$;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000003',true);
do $$ begin
  begin perform public.accept_luke_collaborator_invite((select token from collab_token));
    raise exception 'Wrong email accepted editor invite';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000002',true);
do $$ declare snapshot jsonb; changed jsonb; begin
  assert public.accept_luke_collaborator_invite((select token from collab_token))='collab-calendar';
  snapshot:=public.get_luke_workspace();
  assert snapshot->'data'->'calendars'->0->>'access'='collaborator';
  assert snapshot->'versions'->>'collab-calendar'='1';
  assert public.luke_can_edit('collab-calendar');
  changed:=snapshot->'data'->'calendars'->0 || jsonb_build_object('title','Sammen oppdatert');
  perform public.save_luke_workspace(jsonb_build_array(jsonb_build_object('document',changed,'expectedRevision',1)),
    '[]','[]','{}');
  assert public.get_luke_workspace()->'data'->'calendars'->0->>'title'='Sammen oppdatert';
  begin
    perform public.save_luke_workspace('[]',jsonb_build_array(jsonb_build_object('id','collab-calendar','expectedRevision',2)),
      '[]','{}');
    raise exception 'Editor deleted original calendar';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000003',true);
do $$ begin
  assert public.get_luke_workspace()->'data'->'calendars'='[]';
  begin
    perform public.save_luke_workspace(jsonb_build_array(jsonb_build_object('document',
      jsonb_build_object('id','collab-calendar','title','Uautorisert','year',2026,'doors',
        (select jsonb_agg(jsonb_build_object('day',day,'kind','message','title','','body','') order by day)
          from generate_series(1,24) day)),'expectedRevision',2)),'[]','[]','{}');
    raise exception 'Outsider edited calendar';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert public.get_luke_workspace()->'data'->'calendars'->0->>'title'='Sammen oppdatert';
  assert public.get_luke_collaborators('collab-calendar')->0->>'hasAccess'='true';
  assert jsonb_array_length(public.get_luke_participants('collab-calendar')->'participants')=2;
  assert exists(select 1 from jsonb_array_elements(public.get_luke_participants('collab-calendar')->'participants') p
    where p->>'email'='editor-collab@example.invalid' and p->>'role'='collaborator');
  assert exists(select 1 from jsonb_array_elements(public.get_luke_participants('collab-calendar')->'participants') p
    where p->>'email'='recipient-collab@example.invalid' and p->>'role'='recipient');
  perform public.revoke_luke_collaborator('collab-calendar','editor-collab@example.invalid');
  assert jsonb_array_length(public.get_luke_participants('collab-calendar')->'participants')=1;
  perform public.revoke_luke_invitation('collab-calendar','recipient-collab@example.invalid');
  assert jsonb_array_length(public.get_luke_participants('collab-calendar')->'participants')=0;
end $$;
select set_config('request.jwt.claim.sub','26000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert not public.luke_can_edit('collab-calendar');
  assert public.get_luke_workspace()->'data'->'calendars'='[]';
  begin perform public.accept_luke_collaborator_invite((select token from collab_token));
    raise exception 'Revoked token restored editor access';
  exception when raise_exception then
    if sqlerrm='Revoked token restored editor access' then raise; end if;
  end;
end $$;
rollback;
select 'collaborators: ok' result;
