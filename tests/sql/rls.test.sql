-- Row Level Security tests. Run through tests/sql/run.sh (see README).
\set ON_ERROR_STOP on
\set QUIET on

create or replace function public.test_expect_fail(q text, label text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    raise notice 'PASS (blocked): %', label;
    return;
  end;
  raise exception 'FAIL (should have been blocked): %', label;
end $$;

create or replace function public.test_expect_count(q text, expected int, label text) returns void language plpgsql as $$
declare n int;
begin
  execute q into n;
  if n is distinct from expected then
    raise exception 'FAIL: % (expected %, got %)', label, expected, n;
  end if;
  raise notice 'PASS: %', label;
end $$;
create or replace function public.test_expect_rows(q text, expected int, label text) returns void language plpgsql as $$
declare n int;
begin
  execute q;
  get diagnostics n = row_count;
  if n <> expected then
    raise exception 'FAIL: % (expected % rows changed, got %)', label, expected, n;
  end if;
  raise notice 'PASS: %', label;
end $$;
grant execute on function public.test_expect_fail(text, text), public.test_expect_count(text, int, text), public.test_expect_rows(text, int, text) to authenticated, anon;

-- two users; the signup trigger must create their profile + preferences rows
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@example.com', '{"display_name":"Alice"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@example.com', '{}');

select public.test_expect_count($$select count(*)::int from public.profiles$$, 2, 'signup trigger created 2 profiles');
select public.test_expect_count($$select count(*)::int from public.user_preferences$$, 2, 'signup trigger created 2 preference rows');
select public.test_expect_count($$select count(*)::int from public.profiles where display_name = 'Alice'$$, 1, 'display_name copied from signup metadata');
select public.test_expect_count($$select count(*)::int from public.categories$$, 7, 'seven categories seeded');

-- ---------------------------------------------------------------- Alice
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);

insert into public.wardrobe_items (id, user_id, category_id, name, color)
select 'a1111111-0000-0000-0000-000000000001', auth.uid(), id, 'Blue shirt', 'Blue' from public.categories where slug = 'tops';
insert into public.wardrobe_items (id, user_id, category_id, name, color)
select 'a1111111-0000-0000-0000-000000000002', auth.uid(), id, 'Black jeans', 'Black' from public.categories where slug = 'bottoms';

insert into public.item_images (item_id, user_id, storage_path)
values ('a1111111-0000-0000-0000-000000000001', auth.uid(),
  'aaaaaaaa-0000-0000-0000-000000000001/a1111111-0000-0000-0000-000000000001/photo.jpg');

insert into public.outfits (id, user_id, name) values ('a2222222-0000-0000-0000-000000000001', auth.uid(), 'Casual');
insert into public.outfit_items (outfit_id, item_id, user_id, position) values
  ('a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', auth.uid(), 0),
  ('a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000002', auth.uid(), 1);
insert into public.outfit_plans (user_id, outfit_id, plan_date)
values (auth.uid(), 'a2222222-0000-0000-0000-000000000001', '2026-12-21');
insert into public.outfit_wears (user_id, outfit_id, item_id, worn_on) values
  (auth.uid(), 'a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', '2026-12-20'),
  (auth.uid(), 'a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000002', '2026-12-20');

insert into storage.objects (bucket_id, name, owner)
values ('wardrobe-images', 'aaaaaaaa-0000-0000-0000-000000000001/a1111111-0000-0000-0000-000000000001/photo.jpg', auth.uid());

select public.test_expect_count($$select count(*)::int from public.wardrobe_items$$, 2, 'Alice sees her 2 items');
select public.test_expect_count($$select count(*)::int from public.outfit_plans$$, 1, 'Alice sees her outfit plan');
select public.test_expect_count($$select count(*)::int from public.outfit_wears$$, 2, 'Alice sees her outfit wear records');
select public.test_expect_fail($$insert into public.outfit_plans (user_id, outfit_id, plan_date) values (auth.uid(), 'a2222222-0000-0000-0000-000000000001', '2026-12-21')$$, 'one outfit plan per user and date');
select public.test_expect_fail($$insert into public.outfit_wears (user_id, outfit_id, item_id, worn_on) values (auth.uid(), 'a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', '2026-12-20')$$, 'duplicate item wear is rejected');
select public.test_expect_fail($$insert into public.wardrobe_items (user_id, category_id, name) select 'bbbbbbbb-0000-0000-0000-000000000002', id, 'Sneaky' from public.categories limit 1$$, 'Alice cannot insert an item for Bob');
select public.test_expect_fail($$insert into public.wardrobe_items (user_id, category_id, name) select auth.uid(), id, '   ' from public.categories limit 1$$, 'empty item name rejected');
select public.test_expect_fail($$insert into public.item_images (item_id, user_id, storage_path) values ('a1111111-0000-0000-0000-000000000002', auth.uid(), 'bbbbbbbb-0000-0000-0000-000000000002/x/y.jpg')$$, 'image path must be inside the owner folder');
select public.test_expect_fail($$insert into public.item_images (item_id, user_id, storage_path) values ('a1111111-0000-0000-0000-000000000001', auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001/a1111111-0000-0000-0000-000000000001/second.jpg')$$, 'only one primary image per item');
select public.test_expect_fail($$insert into public.categories (slug, name) values ('hats', 'Hats')$$, 'users cannot create categories');
select public.test_expect_fail($$insert into storage.objects (bucket_id, name, owner) values ('wardrobe-images', 'bbbbbbbb-0000-0000-0000-000000000002/evil.jpg', auth.uid())$$, 'Alice cannot upload into Bob folder');
select public.test_expect_count($$select count(*)::int from storage.objects$$, 1, 'Alice sees her own file');

-- ---------------------------------------------------------------- Bob
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', false);

select public.test_expect_count($$select count(*)::int from public.wardrobe_items$$, 0, 'Bob sees none of Alice items');
select public.test_expect_count($$select count(*)::int from public.item_images$$, 0, 'Bob sees none of Alice images');
select public.test_expect_count($$select count(*)::int from public.outfits$$, 0, 'Bob sees none of Alice outfits');
select public.test_expect_count($$select count(*)::int from public.outfit_plans$$, 0, 'Bob sees none of Alice outfit plans');
select public.test_expect_count($$select count(*)::int from public.outfit_wears$$, 0, 'Bob sees none of Alice wear history');
select public.test_expect_count($$select count(*)::int from public.outfit_items$$, 0, 'Bob sees none of Alice outfit items');
select public.test_expect_count($$select count(*)::int from public.profiles$$, 1, 'Bob sees only his own profile');
select public.test_expect_count($$select count(*)::int from public.user_preferences$$, 1, 'Bob sees only his own preferences');
select public.test_expect_count($$select count(*)::int from storage.objects$$, 0, 'Bob cannot list Alice files');

select public.test_expect_rows($$update public.wardrobe_items set name = 'hacked'$$, 0, 'Bob cannot update Alice items');
select public.test_expect_rows($$delete from public.wardrobe_items$$, 0, 'Bob cannot delete Alice items');
select public.test_expect_rows($$update public.profiles set display_name = 'hacked' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 0, 'Bob cannot update Alice profile');
select public.test_expect_rows($$delete from storage.objects$$, 0, 'Bob cannot delete Alice files');
select public.test_expect_rows($$update public.outfits set name = 'hacked' where id = 'a2222222-0000-0000-0000-000000000001'$$, 0, 'Bob cannot rename Alice outfit');
select public.test_expect_rows($$update public.outfit_plans set plan_date = '2026-12-22'$$, 0, 'Bob cannot change Alice outfit plans');
select public.test_expect_rows($$delete from public.outfit_wears$$, 0, 'Bob cannot delete Alice wear history');
select public.test_expect_fail($$insert into public.outfit_plans (user_id, outfit_id, plan_date) values ('aaaaaaaa-0000-0000-0000-000000000001', 'a2222222-0000-0000-0000-000000000001', '2026-12-22')$$, 'Bob cannot insert a plan for Alice');
select public.test_expect_fail($$insert into public.outfit_wears (user_id, outfit_id, item_id, worn_on) values ('aaaaaaaa-0000-0000-0000-000000000001', 'a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', '2026-12-22')$$, 'Bob cannot insert wear history for Alice');

insert into public.outfits (id, user_id, name) values ('b2222222-0000-0000-0000-000000000001', auth.uid(), 'Bobs outfit');
select public.test_expect_fail($$insert into public.outfit_items (outfit_id, item_id, user_id) values ('b2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', auth.uid())$$, 'Bob cannot put Alice item into his outfit');
select public.test_expect_fail($$insert into public.outfit_items (outfit_id, item_id, user_id) values ('a2222222-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001')$$, 'Bob cannot write rows as Alice');

-- ---------------------------------------------------------------- anonymous
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select public.test_expect_fail($$select * from public.wardrobe_items$$, 'anonymous cannot read items');
select public.test_expect_fail($$select * from public.profiles$$, 'anonymous cannot read profiles');
select public.test_expect_fail($$select * from public.categories$$, 'anonymous cannot read categories');
select public.test_expect_fail($$select * from public.outfit_plans$$, 'anonymous cannot read outfit plans');

-- ---------------------------------------------------------------- Alice again: data intact + cascades
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', false);
select public.test_expect_count($$select count(*)::int from public.wardrobe_items where name <> 'hacked'$$, 2, 'Alice items untouched by Bob');
select public.test_expect_count($$select count(*)::int from public.profiles where display_name = 'Alice'$$, 1, 'Alice profile untouched by Bob');
select public.test_expect_count($$select count(*)::int from storage.objects$$, 1, 'Alice file untouched by Bob');

delete from public.wardrobe_items where id = 'a1111111-0000-0000-0000-000000000001';
select public.test_expect_count($$select count(*)::int from public.item_images$$, 0, 'deleting an item deletes its image rows');
select public.test_expect_count($$select count(*)::int from public.outfit_items$$, 1, 'deleting an item removes it from outfits');
select public.test_expect_count($$select count(*)::int from public.outfit_wears$$, 1, 'deleting an item removes its wear record');
delete from public.outfits where id = 'a2222222-0000-0000-0000-000000000001';
select public.test_expect_count($$select count(*)::int from public.outfit_items$$, 0, 'deleting an outfit deletes its outfit_items');
select public.test_expect_count($$select count(*)::int from public.outfit_plans$$, 0, 'deleting an outfit deletes its plans');
select public.test_expect_count($$select count(*)::int from public.outfit_wears$$, 0, 'deleting an outfit deletes its wear history');

reset role;
select public.test_expect_count($$select count(*)::int from storage.buckets where id = 'wardrobe-images' and public = false$$, 1, 'wardrobe-images bucket exists and is private');

drop function public.test_expect_fail(text, text);
drop function public.test_expect_count(text, int, text);
drop function public.test_expect_rows(text, int, text);
\echo ALL SQL TESTS PASSED
