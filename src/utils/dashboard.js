import { CATEGORIES } from '../constants/categories';

/** Numbers and lists for the Home dashboard, computed from real data. */
export function buildDashboardStats(items, outfits) {
  const active = items.filter((item) => !item.isArchived);
  const sortedNewest = [...active].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const categoryCounts = CATEGORIES.map((category) => ({
    slug: category.slug,
    name: category.name,
    icon: category.icon,
    count: active.filter((item) => item.categorySlug === category.slug).length,
  }));

  return {
    totalItems: active.length,
    archivedItems: items.length - active.length,
    categoryCounts,
    recentItems: sortedNewest.slice(0, 6),
    favoriteItems: sortedNewest.filter((item) => item.isFavorite).slice(0, 6),
    favoriteCount: active.filter((item) => item.isFavorite).length,
    outfitCount: outfits.length,
  };
}
