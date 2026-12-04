-- Disposable test database only, after the foundation and all pilot SQL.
begin;
insert into auth.users(id) values
 ('11000000-0000-4000-8000-000000000001'),('11000000-0000-4000-8000-000000000002'),('11000000-0000-4000-8000-000000000003');
insert into public.suppliers(id,slug,display_name) values
 ('31000000-0000-4000-8000-000000000001','ridge-fixture','Ridge Fixture'),
 ('31000000-0000-4000-8000-000000000002','harbor-fixture','Harbor Fixture');
insert into public.stores(id,supplier_id,slug,display_name) values
 ('65dbffd1-5bc0-4eaf-9179-b784261f3721','31000000-0000-4000-8000-000000000001','ridge-fixture','Ridge Fixture'),
 ('21000000-0000-4000-8000-000000000002','31000000-0000-4000-8000-000000000002','harbor-fixture','Harbor Fixture');
insert into public.supplier_memberships(supplier_id,user_id,role) values
 ('31000000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','owner'),
 ('31000000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000002','manager'),
 ('31000000-0000-4000-8000-000000000002','11000000-0000-4000-8000-000000000003','owner');
insert into public.pilot_storefronts(id,preview_hostname,name) values
 ('65dbffd1-5bc0-4eaf-9179-b784261f3721','ridge-and-trail.test','Ridge Fixture'),
 ('21000000-0000-4000-8000-000000000002','harbor-notes.test','Harbor Fixture');
insert into apex_pilot_private.publication_reader(digest)
 values (sha256(convert_to('disposable-test-only','UTF8')));
set local role authenticated;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000001',true);
insert into public.pilot_store_publications(store_id,snapshot) values
 ('65dbffd1-5bc0-4eaf-9179-b784261f3721','{"name":"Initial fixture","products":[]}');
update public.pilot_store_publications set snapshot='{"name":"Changed fixture","products":[]}' returning store_id;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000002',true);
do $$
begin
 if (select count(*) from public.pilot_store_publications)<>0 then raise exception 'Manager saw publication'; end if;
 delete from public.pilot_store_publications;
 if found then raise exception 'Manager removed publication'; end if;
end $$;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000003',true);
do $$
begin
 if (select count(*) from public.pilot_store_publications)<>0 then raise exception 'Other owner saw publication'; end if;
 begin
  insert into public.pilot_store_publications(store_id,snapshot) values ('21000000-0000-4000-8000-000000000002','{}');
  raise exception 'Other owner published their unmapped tenant';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
-- Even if another row were added by an administrator, the reader is scoped to Ridge.
insert into public.pilot_store_publications(store_id,snapshot) values ('21000000-0000-4000-8000-000000000002','{"name":"Unmapped fixture"}');
set local role anon;
do $$
begin
 if (select count(store_id) from public.pilot_store_publications)<>0 then raise exception 'A publication leaked without the key'; end if;
end $$;
select set_config('request.headers','{"x-apex-pilot-reader":"wrong"}',true);
do $$
begin
 if (select count(store_id) from public.pilot_store_publications)<>0 then raise exception 'Wrong key could read'; end if;
end $$;
select set_config('request.headers','{"x-apex-pilot-reader":"disposable-test-only"}',true);
do $$
begin
 if (select count(store_id) from public.pilot_store_publications)<>1 then raise exception 'Publication reader exposed the wrong scope'; end if;
 if (select snapshot->>'name' from public.pilot_store_publications)<>'Changed fixture' then raise exception 'Could not read the changed snapshot'; end if;
 begin
  perform digest from apex_pilot_private.publication_reader;
  raise exception 'Reader can see digest';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
update public.stores set is_public=true where slug='ridge-fixture';
set local role anon;
do $$
begin
 if (select count(store_id) from public.pilot_store_publications)<>0 then raise exception 'Public store was still mirrored into the pilot'; end if;
end $$;
reset role;
update public.stores set is_public=false where slug='ridge-fixture';
set local role authenticated;
select set_config('request.jwt.claim.sub','11000000-0000-4000-8000-000000000001',true);
delete from public.pilot_store_publications returning store_id;
reset role;
set local role anon;
do $$
begin
 if (select count(store_id) from public.pilot_store_publications)<>0 then raise exception 'Unpublish left content visible'; end if;
end $$;
reset role;
rollback;
