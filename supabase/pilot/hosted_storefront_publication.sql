-- Protected preview only. No rows are published by applying this script.
begin;
create schema if not exists apex_pilot_private;
revoke all on schema apex_pilot_private from public, anon, authenticated;
grant usage on schema apex_pilot_private to anon;
create table if not exists apex_pilot_private.publication_reader (
 singleton boolean primary key default true check (singleton),
 digest bytea not null check (octet_length(digest)=32)
);
revoke all on apex_pilot_private.publication_reader from public, anon, authenticated;

-- The only elevated operation compares an exact 256-bit server-only capability.
-- The helper is outside exposed API schemas and never returns the hash or data.
create function apex_pilot_private.can_read_publication(target_id uuid) returns boolean
 language sql stable security definer set search_path = ''
 as $$
 select exists (
  select 1 from apex_pilot_private.publication_reader
  where digest=pg_catalog.sha256(pg_catalog.convert_to(
   coalesce(nullif(current_setting('request.headers', true),'')::jsonb ->> 'x-apex-pilot-reader',''), 'UTF8'))
 ) and exists (
  select 1 from public.pilot_storefronts b join public.stores s on s.id=b.id
  where b.id=target_id and b.preview_hostname='ridge-and-trail.test' and not s.is_public
 )
 $$;
revoke all on function apex_pilot_private.can_read_publication(uuid) from public, anon, authenticated;
grant execute on function apex_pilot_private.can_read_publication(uuid) to anon;

create table public.pilot_store_publications (
 store_id uuid primary key references public.pilot_storefronts(id) on delete cascade,
 snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=290000),
 published_at timestamptz not null default statement_timestamp()
);
alter table public.pilot_store_publications enable row level security;
revoke all on public.pilot_store_publications from public, anon, authenticated;
grant select(store_id,snapshot) on public.pilot_store_publications to anon;
grant select, insert(store_id,snapshot), update(snapshot,published_at), delete on public.pilot_store_publications to authenticated;
create policy pilot_publication_reader on public.pilot_store_publications for select to anon
 using (apex_pilot_private.can_read_publication(store_id));

-- Owner authorization is enforced in Postgres for reads and every possible write.
-- The referenced pilot branding row is itself RLS restricted to private stores.
create policy pilot_publication_owner on public.pilot_store_publications for all to authenticated
 using (exists (
   select 1 from public.pilot_storefronts b join public.stores s on s.id=b.id
   join public.supplier_memberships m on m.supplier_id=s.supplier_id
   where b.id=pilot_store_publications.store_id and not s.is_public
    and m.user_id=(select auth.uid()) and m.role='owner'
    and b.preview_hostname='ridge-and-trail.test'
 ))
 with check (exists (
   select 1 from public.pilot_storefronts b join public.stores s on s.id=b.id
   join public.supplier_memberships m on m.supplier_id=s.supplier_id
   where b.id=pilot_store_publications.store_id and not s.is_public
    and m.user_id=(select auth.uid()) and m.role='owner'
    and b.preview_hostname='ridge-and-trail.test'
 ));
commit;
