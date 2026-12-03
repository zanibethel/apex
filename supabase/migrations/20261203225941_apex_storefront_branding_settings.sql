-- Presentation only: no writes to store, host, catalog, order, or payment records.
-- A deployment selects its fixed row; preview branding is never customer-readable.
create table public.apex_storefront_branding (
 scope text primary key check (scope in ('live','preview')),
 display_name text not null default '' check (char_length(btrim(display_name))=0 or char_length(btrim(display_name)) between 2 and 60),
 tagline text not null default '' check (char_length(tagline)<=160),
 custom_palette boolean not null default false,
 "primary" text not null default '#C60038' check ("primary" ~ '^#[0-9A-Fa-f]{6}$'),
 secondary text not null default '#BBC2CC' check (secondary ~ '^#[0-9A-Fa-f]{6}$'),
 background text not null default '#07080B' check (background ~ '^#[0-9A-Fa-f]{6}$'),
 surface text not null default '#121318' check (surface ~ '^#[0-9A-Fa-f]{6}$'),
 logo text check (char_length(logo)<=175000 and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$')
);
insert into public.apex_storefront_branding(scope) values ('live'),('preview');
alter table public.apex_storefront_branding enable row level security;
revoke all on public.apex_storefront_branding from public,anon,authenticated;
grant select on public.apex_storefront_branding to anon,authenticated;
grant update(display_name,tagline,custom_palette,"primary",secondary,background,surface,logo)
 on public.apex_storefront_branding to authenticated;
create policy apex_live_branding_read on public.apex_storefront_branding
 for select to anon,authenticated using (scope='live');
create policy apex_admin_preview_branding_read on public.apex_storefront_branding
 for select to authenticated using (
  scope='preview' and (select auth.uid()) is not null
  and (select auth.jwt()) #>> '{app_metadata,apex_role}' = 'platform_admin'
  and (select auth.jwt()) ->> 'is_anonymous' is distinct from 'true'
 );
create policy apex_admin_branding_update on public.apex_storefront_branding
 for update to authenticated
 using (
  (select auth.uid()) is not null
  and (select auth.jwt()) #>> '{app_metadata,apex_role}' = 'platform_admin'
  and (select auth.jwt()) ->> 'is_anonymous' is distinct from 'true'
 )
 with check (
  (select auth.uid()) is not null
  and (select auth.jwt()) #>> '{app_metadata,apex_role}' = 'platform_admin'
  and (select auth.jwt()) ->> 'is_anonymous' is distinct from 'true'
 );
