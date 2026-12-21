-- =====================================================================
-- Personal Wardrobe - migration 2 of 3: Row Level Security
-- Every table is locked down. A signed-in user can only touch their own rows.
-- The anonymous (not signed in) role gets no access at all.
-- =====================================================================

alter table public.profiles         enable row level security;
alter table public.categories       enable row level security;
alter table public.wardrobe_items   enable row level security;
alter table public.item_images      enable row level security;
alter table public.outfits          enable row level security;
alter table public.outfit_items     enable row level security;
alter table public.user_preferences enable row level security;

-- Remove the broad default grants and give back only what the app needs.
revoke all on public.profiles, public.categories, public.wardrobe_items,
  public.item_images, public.outfits, public.outfit_items,
  public.user_preferences from anon;

revoke all on public.categories from authenticated;
grant select on public.categories to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.wardrobe_items, public.item_images, public.outfits,
  public.outfit_items, public.user_preferences to authenticated;

-- ---------- categories: read-only for signed-in users ----------
drop policy if exists "categories_select_authenticated" on public.categories;
create policy "categories_select_authenticated" on public.categories
  for select to authenticated using (true);

-- ---------- profiles: id = auth.uid() ----------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------- wardrobe_items ----------
drop policy if exists "wardrobe_items_select_own" on public.wardrobe_items;
create policy "wardrobe_items_select_own" on public.wardrobe_items
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "wardrobe_items_insert_own" on public.wardrobe_items;
create policy "wardrobe_items_insert_own" on public.wardrobe_items
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "wardrobe_items_update_own" on public.wardrobe_items;
create policy "wardrobe_items_update_own" on public.wardrobe_items
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "wardrobe_items_delete_own" on public.wardrobe_items;
create policy "wardrobe_items_delete_own" on public.wardrobe_items
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- item_images ----------
drop policy if exists "item_images_select_own" on public.item_images;
create policy "item_images_select_own" on public.item_images
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "item_images_insert_own" on public.item_images;
create policy "item_images_insert_own" on public.item_images
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "item_images_update_own" on public.item_images;
create policy "item_images_update_own" on public.item_images
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "item_images_delete_own" on public.item_images;
create policy "item_images_delete_own" on public.item_images
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- outfits ----------
drop policy if exists "outfits_select_own" on public.outfits;
create policy "outfits_select_own" on public.outfits
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "outfits_insert_own" on public.outfits;
create policy "outfits_insert_own" on public.outfits
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "outfits_update_own" on public.outfits;
create policy "outfits_update_own" on public.outfits
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "outfits_delete_own" on public.outfits;
create policy "outfits_delete_own" on public.outfits
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- outfit_items ----------
-- The composite foreign keys (see migration 1) additionally prove that both the
-- outfit and the wardrobe item belong to the same user.
drop policy if exists "outfit_items_select_own" on public.outfit_items;
create policy "outfit_items_select_own" on public.outfit_items
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "outfit_items_insert_own" on public.outfit_items;
create policy "outfit_items_insert_own" on public.outfit_items
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "outfit_items_update_own" on public.outfit_items;
create policy "outfit_items_update_own" on public.outfit_items
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "outfit_items_delete_own" on public.outfit_items;
create policy "outfit_items_delete_own" on public.outfit_items
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- user_preferences ----------
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own" on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own" on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own" on public.user_preferences
  for delete to authenticated using ((select auth.uid()) = user_id);
