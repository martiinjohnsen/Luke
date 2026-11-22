begin;
insert into auth.users(id,email) values
 ('cd000000-0000-4000-8000-000000000001','code-owner@example.invalid'),
 ('cd000000-0000-4000-8000-000000000002','code-other@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('code-calendar','cd000000-0000-4000-8000-000000000001',
  jsonb_build_object('id','code-calendar','title','Kodekalender','year',2020,'doors',
    (select jsonb_agg(jsonb_build_object('day',day,'kind','message','title','','body','God jul!') order by day)
      from generate_series(1,24) day)));
create temporary table code_vars(k text primary key,v text);
grant all on code_vars to authenticated,service_role;

set local role authenticated;
select set_config('request.jwt.claim.sub','cd000000-0000-4000-8000-000000000001',true);
do $$ begin
  assert not has_function_privilege('authenticated','public.redeem_luke_free_share(uuid,text,text)','EXECUTE');
  assert not has_function_privilege('anon','public.redeem_luke_free_share(uuid,text,text)','EXECUTE');
end $$;
reset role;
set local role service_role;
insert into code_vars values('first',public.redeem_luke_free_share('cd000000-0000-4000-8000-000000000001','code-calendar','person')->>'id');
do $$ declare o jsonb; begin
  o:=public.redeem_luke_free_share('cd000000-0000-4000-8000-000000000001','code-calendar','person');
  assert o->>'id'=(select v from code_vars where k='first'),'Retry created duplicate free order';
  assert o->>'amount'='1900' and o->>'discountAmount'='1900' and o->>'status'='paid';
  assert o->'emails'='null'::jsonb and o->'sessionId'='null'::jsonb;
  begin
    perform public.redeem_luke_free_share('cd000000-0000-4000-8000-000000000002','code-calendar','person');
    raise exception 'Another user redeemed on owner calendar';
  exception when insufficient_privilege then null; end;
  begin
    perform public.redeem_luke_free_share('cd000000-0000-4000-8000-000000000001','code-calendar','wrong');
    raise exception 'Invalid package redeemed';
  exception when raise_exception then if sqlerrm='Invalid package redeemed' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','cd000000-0000-4000-8000-000000000001',true);
do $$ declare o jsonb; begin
  o:=public.get_luke_share_orders('code-calendar')->0;
  assert o->>'id'=(select v from code_vars where k='first'),'Free order not visible to owner';
  assert o->>'discountAmount'='1900','Discount not exposed to UI';
  assert public.begin_luke_share_order('code-calendar','person')->>'id'=o->>'id','Unused free order was not reused';
end $$;
select public.create_luke_paid_invitation((select v::uuid from code_vars where k='first'),'["recipient@example.invalid"]','God jul!');
reset role;
set local role service_role;
do $$ declare o jsonb; begin
  o:=public.redeem_luke_free_share('cd000000-0000-4000-8000-000000000001','code-calendar','person');
  assert o->>'id'<>(select v from code_vars where k='first'),'Spent code order was reused';
  assert o->>'discountAmount'='1900';
  o:=public.redeem_luke_free_share('cd000000-0000-4000-8000-000000000001','code-calendar','group');
  assert o->>'amount'='2900' and o->>'discountAmount'='2900','Group discount failed';
end $$;
reset role;
rollback;
select 'Share codes: server-only redemption, free orders, retries and paid invitations OK' as result;
