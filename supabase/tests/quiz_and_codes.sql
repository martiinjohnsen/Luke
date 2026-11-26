begin;
insert into auth.users(id,email) values
 ('ce000000-0000-4000-8000-000000000001','once@example.invalid'),
 ('ce000000-0000-4000-8000-000000000002','martin.johnsen@outlook.com'),
 ('ce000000-0000-4000-8000-000000000003','legacy@example.invalid');
insert into public.luke_calendars(id,owner_id,document) values
 ('new-code-1','ce000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors','[]'::jsonb)),
 ('new-code-2','ce000000-0000-4000-8000-000000000001',jsonb_build_object('year',2020,'doors','[]'::jsonb)),
 ('admin-code-1','ce000000-0000-4000-8000-000000000002',jsonb_build_object('year',2020,'doors','[]'::jsonb)),
 ('legacy-code-1','ce000000-0000-4000-8000-000000000003',jsonb_build_object('year',2020,'doors','[]'::jsonb));
insert into public.luke_members(calendar_id,user_id) values('admin-code-1','ce000000-0000-4000-8000-000000000001');
insert into public.luke_answers(calendar_id,user_id,question_key,response,result) values
 ('admin-code-1','ce000000-0000-4000-8000-000000000001','1-0-test','{"answer":1}'::jsonb,'{"correct":true}'::jsonb);
set local role service_role;
do $$ declare first_id text; second_id text; begin
  first_id:=public.redeem_luke_free_share('ce000000-0000-4000-8000-000000000001','new-code-1','person','once')->>'id';
  assert first_id is not null;
  begin
    perform public.redeem_luke_free_share('ce000000-0000-4000-8000-000000000001','new-code-2','group','once');
    raise exception 'One-time code was reused';
  exception when raise_exception then
    if sqlerrm='One-time code was reused' then raise; end if;
    assert sqlerrm like '%allerede brukt%';
  end;
  first_id:=public.redeem_luke_free_share('ce000000-0000-4000-8000-000000000002','admin-code-1','person','admin')->>'id';
  update public.luke_share_orders set emails='["first@example.invalid"]'::jsonb where id=first_id::uuid;
  second_id:=public.redeem_luke_free_share('ce000000-0000-4000-8000-000000000002','admin-code-1','person','admin')->>'id';
  assert second_id<>first_id,'Admin code did not create another entitlement';
  begin
    perform public.redeem_luke_free_share('ce000000-0000-4000-8000-000000000001','new-code-1','person','admin');
    raise exception 'Admin code allowed on a regular account';
  exception when insufficient_privilege then null; end;
  insert into public.luke_share_orders(owner_id,calendar_id,kind,amount,discount_amount,promotion_code,status,livemode)
    values('ce000000-0000-4000-8000-000000000003','legacy-code-1','person',1900,1900,'free-share-v1','paid',false);
  begin
    perform public.redeem_luke_free_share('ce000000-0000-4000-8000-000000000003','legacy-code-1','group','once');
    raise exception 'Legacy code was ignored';
  exception when raise_exception then if sqlerrm='Legacy code was ignored' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','ce000000-0000-4000-8000-000000000001',true);
do $$ declare o jsonb; begin
  o:=public.begin_luke_share_order('new-code-1','person');
  assert o->>'discountAmount'='0','Paid checkout reused a free entitlement';
  assert not (public.get_luke_participants('admin-code-1')->'participants'->0 ? 'answers'),
    'Recipient saw private answers';
end $$;
select set_config('request.jwt.claim.sub','ce000000-0000-4000-8000-000000000002',true);
do $$ begin
  assert public.get_luke_participants('admin-code-1')->'participants'->0->'answers'->'1-0-test'->'result'->>'correct'='true',
    'Owner could not inspect a participant answer';
end $$;
reset role;
rollback;
select 'Quiz and codes: one-time account use, admin-only reuse, paid choice and legacy use OK' as result;
