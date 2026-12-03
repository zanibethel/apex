-- Review-only shared Apex pilot. Verify in a disposable database before rollout.
-- Reuses the canonical Apex stores, suppliers, and authenticated memberships.
begin;
create table public.pilot_storefronts (
 id uuid primary key references public.stores(id) on delete cascade,
 preview_hostname text not null unique check (char_length(preview_hostname)<=253
  and preview_hostname ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.test$'),
 name text not null check (char_length(btrim(name)) between 2 and 60),
 tagline text not null default '' check (char_length(tagline)<=160),
 accent text not null default '#276752' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
 logo text check (char_length(logo)<=175000 and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'),
 requested_domain text check (char_length(requested_domain)<=253 and requested_domain ~ '^[a-z0-9][a-z0-9.-]+[a-z0-9]$')
);
create table public.pilot_store_products (
 store_id uuid not null references public.pilot_storefronts(id) on delete cascade,
 sku text not null check (sku ~ '^[A-Za-z0-9._-]{1,60}$'),
 title text not null check (char_length(btrim(title)) between 1 and 120),
 description text not null default '' check (char_length(description)<=1500),
 price_cents bigint not null check (price_cents between 1 and 999999999),
 primary key (store_id,sku)
);
alter table public.pilot_storefronts enable row level security;
alter table public.pilot_store_products enable row level security;
revoke all on public.pilot_storefronts,public.pilot_store_products from public,anon,authenticated;
grant select on public.pilot_storefronts,public.pilot_store_products to authenticated;
grant update(name,tagline,accent,logo,requested_domain) on public.pilot_storefronts to authenticated;
grant insert(store_id,sku,title,description,price_cents) on public.pilot_store_products to authenticated;
-- The join anchors store membership in the existing Apex identity system.
-- The private-store predicate fails closed if a real catalog is made public.
create policy pilot_brand_read on public.pilot_storefronts for select to authenticated
 using (exists(select 1 from public.stores s join public.supplier_memberships m on m.supplier_id=s.supplier_id
  where s.id=pilot_storefronts.id and not s.is_public and m.user_id=(select auth.uid()) and m.role in ('owner','manager')));
create policy pilot_brand_edit on public.pilot_storefronts for update to authenticated
 using (exists(select 1 from public.stores s join public.supplier_memberships m on m.supplier_id=s.supplier_id
  where s.id=pilot_storefronts.id and not s.is_public and m.user_id=(select auth.uid()) and m.role='owner'))
 with check (exists(select 1 from public.stores s join public.supplier_memberships m on m.supplier_id=s.supplier_id
  where s.id=pilot_storefronts.id and not s.is_public and m.user_id=(select auth.uid()) and m.role='owner'));
create policy pilot_product_read on public.pilot_store_products for select to authenticated
 using (exists(select 1 from public.pilot_storefronts b where b.id=pilot_store_products.store_id));
create policy pilot_product_add on public.pilot_store_products for insert to authenticated
 with check (exists(select 1 from public.pilot_storefronts b where b.id=pilot_store_products.store_id));
commit;
