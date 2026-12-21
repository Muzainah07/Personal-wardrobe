/**
 * Pure search / filter / sort helpers for the wardrobe list.
 * Items use the shape produced by services/wardrobe (see mapItemRow).
 */

export const EMPTY_FILTERS = {
  query: '',
  categorySlug: null,
  color: null,
  status: 'active', // 'active' | 'favorites' | 'archived'
  sort: 'newest',
};

export function hasActiveFilters(filters, defaultSort = 'newest') {
  return Boolean(
    String(filters.query || '').trim() ||
      filters.categorySlug ||
      filters.color ||
      (filters.status && filters.status !== 'active') ||
      (filters.sort && filters.sort !== defaultSort),
  );
}

function compareBy(sort) {
  switch (sort) {
    case 'oldest':
      return (a, b) => String(a.createdAt).localeCompare(String(b.createdAt));
    case 'name_asc':
      return (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    case 'name_desc':
      return (a, b) => b.name.localeCompare(a.name, undefined, { sensitivity: 'base' });
    case 'newest':
    default:
      return (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
  }
}

export function applyItemFilters(items, filters = EMPTY_FILTERS) {
  const query = String(filters.query || '').trim().toLowerCase();
  const status = filters.status || 'active';

  const result = items.filter((item) => {
    if (status === 'archived') {
      if (!item.isArchived) return false;
    } else {
      if (item.isArchived) return false;
      if (status === 'favorites' && !item.isFavorite) return false;
    }
    if (filters.categorySlug && item.categorySlug !== filters.categorySlug) return false;
    if (filters.color && String(item.color || '').toLowerCase() !== filters.color.toLowerCase()) {
      return false;
    }
    if (query && !item.name.toLowerCase().includes(query)) return false;
    return true;
  });

  return result.sort(compareBy(filters.sort));
}

/** Count items per category slug (active items only). */
export function countByCategory(items) {
  const counts = {};
  items.forEach((item) => {
    if (item.isArchived) return;
    counts[item.categorySlug] = (counts[item.categorySlug] || 0) + 1;
  });
  return counts;
}

/** Colours that actually exist in the (non-archived or all) items, for the filter row. */
export function availableColors(items) {
  const set = new Map();
  items.forEach((item) => {
    if (item.color) set.set(item.color.toLowerCase(), item.color);
  });
  return [...set.values()].sort((a, b) => a.localeCompare(b));
}
