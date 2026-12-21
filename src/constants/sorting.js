export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
];

export const DEFAULT_SORT = 'newest';
export const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

export const STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'favorites', label: 'Favourites' },
  { value: 'archived', label: 'Archived' },
];
