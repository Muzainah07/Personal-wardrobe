import { CATEGORIES } from '../constants/categories';
import { unwrap } from '../utils/errors';
import { getSupabase } from './supabase';

let cache = null;

/** Categories from the database (ids are needed to save items). Cached for the session. */
export async function fetchCategories({ force = false } = {}) {
  if (cache && !force) return cache;
  const result = await getSupabase()
    .from('categories')
    .select('id, slug, name, sort_order')
    .order('sort_order', { ascending: true });
  const rows = unwrap(result, 'Could not load categories.') || [];

  const iconBySlug = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.icon]));
  cache = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    icon: iconBySlug[row.slug] || 'shirt-outline',
  }));
  return cache;
}

export function clearCategoryCache() {
  cache = null;
}
