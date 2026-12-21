-- Persist one planned outfit per user and calendar day.
create table if not exists public.outfit_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  outfit_id uuid not null,
  plan_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outfit_plans_outfit_owner_fkey
    foreign key (outfit_id, user_id)
    references public.outfits (id, user_id) on delete cascade,
  constraint outfit_plans_user_date_key unique (user_id, plan_date)
);

create index if not exists outfit_plans_user_date_idx
  on public.outfit_plans (user_id, plan_date desc);

drop trigger if exists outfit_plans_set_updated_at on public.outfit_plans;
create trigger outfit_plans_set_updated_at before update on public.outfit_plans
  for each row execute function public.set_updated_at();

alter table public.outfit_plans enable row level security;

revoke all on public.outfit_plans from anon;
grant select, insert, update, delete on public.outfit_plans to authenticated;

drop policy if exists "outfit_plans_select_own" on public.outfit_plans;
create policy "outfit_plans_select_own" on public.outfit_plans
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "outfit_plans_insert_own" on public.outfit_plans;
create policy "outfit_plans_insert_own" on public.outfit_plans
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "outfit_plans_update_own" on public.outfit_plans;
create policy "outfit_plans_update_own" on public.outfit_plans
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "outfit_plans_delete_own" on public.outfit_plans;
create policy "outfit_plans_delete_own" on public.outfit_plans
  for delete to authenticated using ((select auth.uid()) = user_id);
