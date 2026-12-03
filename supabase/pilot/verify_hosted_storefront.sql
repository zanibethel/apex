-- Disposable test database only. The runner supplies Supabase-style roles/auth.uid().
insert into auth.users(id) values
 ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
insert into public.pilot_storefronts (id,slug,name) values
 ('20000000-0000-4000-8000-000000000001','ridge-and-trail','Ridge & Trail'),
 ('20000000-0000-4000-8000-000000000002','harbor-notes','Harbor Notes');
insert into public.pilot_store_members values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','owner'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','owner');
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $$
begin
 if (select count(*) from public.pilot_storefronts)<>1 then raise exception 'Owner isolation failed'; end if;
 update public.pilot_storefronts set name='Ridge & Trail Outdoors' where slug='ridge-and-trail';
 if not found then raise exception 'Owner cannot save branding'; end if;
 update public.pilot_storefronts set name='Not allowed' where slug='harbor-notes';
 if found then raise exception 'Cross-store brand write allowed'; end if;
 insert into public.pilot_store_products(store_id,sku,title,price_cents)
  values ('20000000-0000-4000-8000-000000000001','DEMO-01','Fictional Bottle',2400);
 begin
  insert into public.pilot_store_products(store_id,sku,title,price_cents)
   values ('20000000-0000-4000-8000-000000000002','DEMO-02','Not allowed',1200);
  raise exception 'Cross-store product insert allowed';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.pilot_store_members values
   ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','owner');
  raise exception 'Self-assigned membership allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
do $$
begin
 if (select count(*) from public.pilot_storefronts)<>1 or (select name from public.pilot_storefronts)<>'Harbor Notes'
  or (select count(*) from public.pilot_store_products)<>0 then raise exception 'Second owner can see first store'; end if;
 insert into public.pilot_store_products(store_id,sku,title,price_cents)
  values ('20000000-0000-4000-8000-000000000002','DEMO-01','Fictional Notebook',1600);
 if (select title from public.pilot_store_products)<>'Fictional Notebook' then raise exception 'Store-specific SKU scope failed'; end if;
end $$;
reset role;
set role anon;
do $$
begin
 begin
  perform * from public.pilot_storefronts;
  raise exception 'Unauthenticated storefront read allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
