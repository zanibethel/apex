-- Apply ONLY to a separately provisioned sandbox. Never run in Apex production.
begin;
create table public.pilot_storefronts (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'),
 name text not null check (char_length(btrim(name)) between 2 and 60),
 tagline text not null default '' check (char_length(tagline)<=160),
 accent text not null default '#276752' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
 logo text check (char_length(logo)<=175000 and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'),
 requested_domain text check (char_length(requested_domain)<=253 and requested_domain ~ '^[a-z0-9][a-z0-9.-]+[a-z0-9]$')
);
create table public.pilot_store_members (
 store_id uuid not null references public.pilot_storefronts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','manager')),
 primary key(store_id,user_id)
);
create index pilot_store_members_by_user on public.pilot_store_members(user_id,store_id);
create table public.pilot_store_products (
 store_id uuid not null references public.pilot_storefronts(id) on delete cascade,
 sku text not null check (sku ~ '^[A-Za-z0-9._-]{1,60}$'),
 title text not null check (char_length(btrim(title)) between 1 and 120),
 description text not null default '' check (char_length(description)<=1500),
 price_cents bigint not null check (price_cents between 1 and 999999999),
 primary key (store_id,sku)
);
alter table public.pilot_storefronts enable row level security;
alter table public.pilot_store_members enable row level security;
alter table public.pilot_store_products enable row level security;
revoke all on public.pilot_storefronts,public.pilot_store_members,public.pilot_store_products from public,anon,authenticated;
grant select on public.pilot_storefronts,public.pilot_store_members,public.pilot_store_products to authenticated;
grant update(name,tagline,accent,logo,requested_domain) on public.pilot_storefronts to authenticated;
grant insert(store_id,sku,title,description,price_cents), update(title,description,price_cents) on public.pilot_store_products to authenticated;
create policy pilot_members_self on public.pilot_store_members for select to authenticated
 using (user_id=(select auth.uid()));
create policy pilot_brand_read on public.pilot_storefronts for select to authenticated
 using (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_storefronts.id and m.user_id=(select auth.uid())));
create policy pilot_brand_edit on public.pilot_storefronts for update to authenticated
 using (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_storefronts.id and m.user_id=(select auth.uid()) and m.role='owner'))
 with check (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_storefronts.id and m.user_id=(select auth.uid()) and m.role='owner'));
create policy pilot_product_read on public.pilot_store_products for select to authenticated
 using (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_store_products.store_id and m.user_id=(select auth.uid())));
create policy pilot_product_add on public.pilot_store_products for insert to authenticated
 with check (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_store_products.store_id and m.user_id=(select auth.uid())));
create policy pilot_product_edit on public.pilot_store_products for update to authenticated
 using (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_store_products.store_id and m.user_id=(select auth.uid())))
 with check (exists(select 1 from public.pilot_store_members m where m.store_id=pilot_store_products.store_id and m.user_id=(select auth.uid())));
commit;
