-- =====================================================================
-- Personal Wardrobe - migration 1 of 3: tables, constraints, indexes
-- Safe to run once on a fresh Supabase project. It never drops data.
-- =====================================================================

-- ---------- helper: keep updated_at current ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles (one row per auth user) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text
    check (display_name is null or char_length(btrim(display_name)) between 1 and 60),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- categories (shared, read-only reference data) ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.categories (slug, name, sort_order) values
  ('tops',        'Tops',        1),
  ('bottoms',     'Bottoms',     2),
  ('dresses',     'Dresses',     3),
  ('outerwear',   'Outerwear',   4),
  ('shoes',       'Shoes',       5),
  ('bags',        'Bags',        6),
  ('accessories', 'Accessories', 7)
on conflict (slug) do nothing;

-- ---------- wardrobe_items ----------
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  color text check (color is null or char_length(btrim(color)) between 1 and 30),
  size text check (size is null or char_length(btrim(size)) between 1 and 20),
  description text check (description is null or char_length(description) <= 500),
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- lets child tables prove that an item belongs to the same user
  constraint wardrobe_items_id_user_key unique (id, user_id)
);

create index if not exists wardrobe_items_user_created_idx
  on public.wardrobe_items (user_id, created_at desc);
create index if not exists wardrobe_items_user_category_idx
  on public.wardrobe_items (user_id, category_id);
create index if not exists wardrobe_items_user_flags_idx
  on public.wardrobe_items (user_id, is_archived, is_favorite);

-- ---------- item_images ----------
create table if not exists public.item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null unique,
  is_primary boolean not null default true,
  created_at timestamptz not null default now(),
  constraint item_images_item_owner_fkey
    foreign key (item_id, user_id)
    references public.wardrobe_items (id, user_id) on delete cascade,
  -- image files must live in the owner's own folder: <user_id>/<item_id>/<file>
  constraint item_images_path_check
    check (storage_path like (user_id::text || '/' || item_id::text || '/%'))
);

create index if not exists item_images_item_idx on public.item_images (item_id);
create index if not exists item_images_user_idx on public.item_images (user_id);
create unique index if not exists item_images_one_primary_idx
  on public.item_images (item_id) where is_primary;

-- ---------- outfits ----------
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outfits_id_user_key unique (id, user_id)
);

create index if not exists outfits_user_created_idx
  on public.outfits (user_id, created_at desc);

-- ---------- outfit_items ----------
-- The two composite foreign keys guarantee that an outfit can only contain
-- items that belong to the SAME user as the outfit.
create table if not exists public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null,
  item_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint outfit_items_outfit_owner_fkey
    foreign key (outfit_id, user_id)
    references public.outfits (id, user_id) on delete cascade,
  constraint outfit_items_item_owner_fkey
    foreign key (item_id, user_id)
    references public.wardrobe_items (id, user_id) on delete cascade,
  constraint outfit_items_unique_item unique (outfit_id, item_id)
);

create index if not exists outfit_items_outfit_idx on public.outfit_items (outfit_id);
create index if not exists outfit_items_item_idx on public.outfit_items (item_id);
create index if not exists outfit_items_user_idx on public.outfit_items (user_id);

-- ---------- user_preferences ----------
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  style_tags text[] not null default '{}'
    check (cardinality(style_tags) <= 10),
  favorite_colors text[] not null default '{}'
    check (cardinality(favorite_colors) <= 12),
  default_sort text not null default 'newest'
    check (default_sort in ('newest', 'oldest', 'name_asc', 'name_desc')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- updated_at triggers ----------
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists wardrobe_items_set_updated_at on public.wardrobe_items;
create trigger wardrobe_items_set_updated_at before update on public.wardrobe_items
  for each row execute function public.set_updated_at();

drop trigger if exists outfits_set_updated_at on public.outfits;
create trigger outfits_set_updated_at before update on public.outfits
  for each row execute function public.set_updated_at();

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ---------- auto-create profile + preferences for new users ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 60), '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Back-fill rows for any users that already exist (does nothing on a fresh project).
insert into public.profiles (id)
select u.id from auth.users u
on conflict (id) do nothing;

insert into public.user_preferences (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;
