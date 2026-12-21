/**
 * Category taxonomy. The slugs match the rows seeded in the database
 * (supabase/migrations/..._initial_schema.sql).
 * `role` is used by the recommendation engine.
 */
export const CATEGORIES = [
  { slug: 'tops', name: 'Tops', icon: 'shirt-outline', role: 'top' },
  { slug: 'bottoms', name: 'Bottoms', icon: 'reorder-two-outline', role: 'bottom' },
  { slug: 'dresses', name: 'Dresses', icon: 'woman-outline', role: 'dress' },
  { slug: 'outerwear', name: 'Outerwear', icon: 'snow-outline', role: 'outer' },
  { slug: 'shoes', name: 'Shoes', icon: 'footsteps-outline', role: 'shoes' },
  { slug: 'bags', name: 'Bags', icon: 'bag-handle-outline', role: 'bag' },
  { slug: 'accessories', name: 'Accessories', icon: 'watch-outline', role: 'accessory' },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));

export function getCategoryIcon(slug) {
  return CATEGORY_BY_SLUG[slug]?.icon || 'shirt-outline';
}
