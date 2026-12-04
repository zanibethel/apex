-- Add color roles only to the private pilot; retain all owner-only RLS.
alter table public.pilot_storefronts
 add column secondary text not null default '#B45309' check (secondary ~ '^#[0-9A-Fa-f]{6}$'),
 add column background text not null default '#F3F1E7' check (background ~ '^#[0-9A-Fa-f]{6}$'),
 add column surface text not null default '#FFFFFF' check (surface ~ '^#[0-9A-Fa-f]{6}$');
grant update(secondary,background,surface) on public.pilot_storefronts to authenticated;
