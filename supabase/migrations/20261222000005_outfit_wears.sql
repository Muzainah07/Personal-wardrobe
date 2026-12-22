-- Record actual outfit wears separately from planned outfits.
create table if not exists public.outfit_wears (
  user_id uuid not null references auth.users (id) on delete cascade,
  outfit_id uuid not null,
  item_id uuid not null,
  worn_on date not null,
  created_at timestamptz not null default now(),
  constraint outfit_wears_user_outfit_item_date_key
    primary key (user_id, outfit_id, item_id, worn_on),
  constraint outfit_wears_outfit_owner_fkey
    foreign key (outfit_id, user_id)
    references public.outfits (id, user_id) on delete cascade,
  constraint outfit_wears_item_owner_fkey
    foreign key (item_id, user_id)
    references public.wardrobe_items (id, user_id) on delete cascade
);

create index if not exists outfit_wears_user_date_idx
  on public.outfit_wears (user_id, worn_on desc);
create index if not exists outfit_wears_user_item_date_idx
  on public.outfit_wears (user_id, item_id, worn_on desc);

alter table public.outfit_wears enable row level security;

revoke all on public.outfit_wears from anon;
grant select, insert, delete on public.outfit_wears to authenticated;

drop policy if exists "outfit_wears_select_own" on public.outfit_wears;
create policy "outfit_wears_select_own" on public.outfit_wears
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "outfit_wears_insert_own" on public.outfit_wears;
create policy "outfit_wears_insert_own" on public.outfit_wears
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "outfit_wears_delete_own" on public.outfit_wears;
create policy "outfit_wears_delete_own" on public.outfit_wears
  for delete to authenticated using ((select auth.uid()) = user_id);
