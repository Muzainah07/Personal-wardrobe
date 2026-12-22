jest.mock('../../src/services/supabase', () => ({ getSupabase: jest.fn() }));
import { getConfigProblem, isSecretKey } from '../../src/config/validateConfig';
import { base64ToArrayBuffer } from '../../src/utils/base64';
import { toFriendlyError } from '../../src/utils/errors';
import { applyItemFilters, availableColors, countByCategory, hasActiveFilters, EMPTY_FILTERS } from '../../src/utils/itemFilters';
import { buildDashboardStats } from '../../src/utils/dashboard';
import { addCalendarDays, formatDateKey, getWeekDates, parseDateKey } from '../../src/utils/calendar';
import { mapItemRow } from '../../src/services/wardrobe';
import { mapOutfitRow } from '../../src/services/outfits';
import { buildWardrobeAnalytics } from '../../src/utils/wardrobeAnalytics';

const jwt = (payload) =>
  `h.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.s`;

describe('config checks', () => {
  test('missing / placeholder / bad url', () => {
    expect(getConfigProblem('', '')).toMatch(/not configured/);
    expect(getConfigProblem('https://YOUR-PROJECT-REF.supabase.co', 'k')).toMatch(/placeholder/);
    expect(getConfigProblem('abc', 'realkey123')).toMatch(/https/);
    expect(getConfigProblem('https://abcd.supabase.co', 'sb_publishable_abc')).toBeNull();
  });
  test('secret keys are refused', () => {
    expect(isSecretKey('sb_secret_abc')).toBe(true);
    expect(isSecretKey(jwt({ role: 'service_role' }))).toBe(true);
    expect(isSecretKey(jwt({ role: 'anon' }))).toBe(false);
    expect(getConfigProblem('https://abcd.supabase.co', jwt({ role: 'service_role' }))).toMatch(/NEVER/);
  });
});

describe('base64', () => {
  test('decodes', () => {
    const bytes = new Uint8Array(base64ToArrayBuffer('SGVsbG8h'));
    expect(String.fromCharCode(...bytes)).toBe('Hello!');
    const padded = new Uint8Array(base64ToArrayBuffer('data:image/jpeg;base64,SGk='));
    expect(String.fromCharCode(...padded)).toBe('Hi');
  });
  test('rejects garbage', () => {
    expect(() => base64ToArrayBuffer('@@@')).toThrow();
  });
});

describe('errors', () => {
  test('friendly messages', () => {
    expect(toFriendlyError({ message: 'Invalid login credentials' })).toMatch(/Incorrect/);
    expect(toFriendlyError({ message: 'Network request failed' })).toMatch(/internet/);
    expect(toFriendlyError({ code: '42501', message: 'x' })).toMatch(/permission/);
    expect(toFriendlyError(null)).toMatch(/wrong/);
  });
});

const row = (o) => ({
  id: o.id, user_id: 'u', name: o.name, category_id: 'c', color: o.color ?? null, size: null,
  description: null, is_favorite: !!o.fav, is_archived: !!o.arch, created_at: o.at, updated_at: o.at,
  category: { id: 'c', slug: o.cat, name: o.cat }, item_images: o.img ? [{ id: 'i', storage_path: o.img, is_primary: true }] : [],
});
const items = [
  row({ id: '1', name: 'Blue Shirt', cat: 'tops', color: 'Blue', at: '2026-01-03', fav: true }),
  row({ id: '2', name: 'black jeans', cat: 'bottoms', color: 'Black', at: '2026-01-02' }),
  row({ id: '3', name: 'Old coat', cat: 'outerwear', color: 'Black', at: '2026-01-01', arch: true, img: 'u/3/a.jpg' }),
].map(mapItemRow);

describe('mappers', () => {
  test('mapItemRow', () => {
    expect(items[2]).toMatchObject({ categorySlug: 'outerwear', isArchived: true, imagePath: 'u/3/a.jpg' });
    expect(items[0].imagePath).toBeNull();
  });
  test('mapOutfitRow sorts by position', () => {
    const o = mapOutfitRow({ id: 'o', name: 'x', outfit_items: [{ item_id: 'b', position: 1 }, { item_id: 'a', position: 0 }] });
    expect(o.itemIds).toEqual(['a', 'b']);
  });
});

describe('filters', () => {
  test('default hides archived', () => {
    expect(applyItemFilters(items, EMPTY_FILTERS).map((i) => i.id)).toEqual(['1', '2']);
  });
  test('archived, favourites, search, category, colour', () => {
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, status: 'archived' }).map((i) => i.id)).toEqual(['3']);
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, status: 'favorites' }).map((i) => i.id)).toEqual(['1']);
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, query: 'JEANS' }).map((i) => i.id)).toEqual(['2']);
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, categorySlug: 'tops' }).map((i) => i.id)).toEqual(['1']);
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, color: 'black' }).map((i) => i.id)).toEqual(['2']);
  });
  test('sorting', () => {
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, sort: 'oldest' }).map((i) => i.id)).toEqual(['2', '1']);
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, sort: 'name_asc' }).map((i) => i.id)).toEqual(['2', '1']);
    expect(applyItemFilters(items, { ...EMPTY_FILTERS, sort: 'name_desc' }).map((i) => i.id)).toEqual(['1', '2']);
  });
  test('helpers', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: 'x' })).toBe(true);
    expect(countByCategory(items)).toEqual({ tops: 1, bottoms: 1 });
    expect(availableColors(items)).toEqual(['Black', 'Blue']);
  });
});

describe('dashboard', () => {
  test('stats from real items', () => {
    const s = buildDashboardStats(items, [{ id: 'o' }]);
    expect(s.totalItems).toBe(2);
    expect(s.archivedItems).toBe(1);
    expect(s.favoriteCount).toBe(1);
    expect(s.outfitCount).toBe(1);
    expect(s.categoryCounts.find((c) => c.slug === 'tops').count).toBe(1);
    expect(s.recentItems[0].id).toBe('1');
  });
});

describe('wardrobe analytics', () => {
  test('handles an empty wardrobe without inventing wear insights', () => {
    const analytics = buildWardrobeAnalytics({
      items: [],
      outfits: [],
      plans: [],
      wears: [],
      today: '2026-12-22',
    });

    expect(analytics).toMatchObject({
      totalClothingItems: 0,
      activeItemCount: 0,
      archivedItemCount: 0,
      savedOutfitCount: 0,
      plannedOutfitCount: 0,
      favoriteCount: 0,
      hasWearData: false,
      wearEventCount: 0,
      mostWornItems: [],
      leastWornItems: [],
      mostWornColors: [],
      mostWornOutfits: [],
      notLoggedRecently: [],
    });
    expect(analytics.categoryCounts.every((category) => category.count === 0)).toBe(true);
  });

  test('reports item, category, outfit, plan and favorite counts separately', () => {
    const analytics = buildWardrobeAnalytics({
      items,
      outfits: [{ id: 'o1', name: 'Casual' }],
      plans: [{ id: 'p1' }, { id: 'p2' }],
      wears: [],
      today: '2026-12-22',
    });

    expect(analytics).toMatchObject({
      totalClothingItems: 3,
      activeItemCount: 2,
      archivedItemCount: 1,
      savedOutfitCount: 1,
      plannedOutfitCount: 2,
      favoriteCount: 1,
      hasWearData: false,
    });
    expect(analytics.categoryCounts.find((category) => category.slug === 'tops').count).toBe(1);
    expect(analytics.categoryCounts.find((category) => category.slug === 'bottoms').count).toBe(1);
  });

  test('derives wear insights only from recorded wear rows and excludes archived items', () => {
    const additionalItem = mapItemRow(row({
      id: '4',
      name: 'Green hat',
      cat: 'accessories',
      color: 'Green',
      at: '2026-01-04',
    }));
    const analytics = buildWardrobeAnalytics({
      items: [...items, additionalItem],
      outfits: [{ id: 'o1', name: 'Casual' }],
      plans: [{ id: 'planned-only' }],
      wears: [
        { outfitId: 'o1', itemId: '1', wornOn: '2026-12-01' },
        { outfitId: 'o1', itemId: '2', wornOn: '2026-10-01' },
        { outfitId: 'o1', itemId: '1', wornOn: '2026-12-10' },
      ],
      today: '2026-12-22',
    });

    expect(analytics.hasWearData).toBe(true);
    expect(analytics.wearEventCount).toBe(3);
    expect(analytics.mostWornItems[0]).toMatchObject({ id: '1', wearCount: 2 });
    expect(analytics.leastWornItems[0]).toMatchObject({ id: '4', wearCount: 0 });
    expect(analytics.mostWornColors[0]).toEqual({ color: 'Blue', count: 2 });
    expect(analytics.mostWornOutfits).toEqual([{ outfit: { id: 'o1', name: 'Casual' }, wearCount: 3 }]);
    expect(analytics.notLoggedRecently.map((item) => item.id)).toEqual(['2', '4']);
    expect(analytics.mostWornItems.some((item) => item.id === '3')).toBe(false);
  });

  test('planned outfits do not count as actual wears when history is missing', () => {
    const analytics = buildWardrobeAnalytics({
      items,
      outfits: [{ id: 'o1', name: 'Casual' }],
      plans: [{ outfitId: 'o1', planDate: '2026-12-21' }],
      wears: [],
      today: '2026-12-22',
    });

    expect(analytics.plannedOutfitCount).toBe(1);
    expect(analytics.hasWearData).toBe(false);
    expect(analytics.mostWornOutfits).toEqual([]);
    expect(analytics.notLoggedRecently).toEqual([]);
  });
});

describe('calendar helpers', () => {
  test('builds a Monday-to-Sunday week and preserves local calendar days', () => {
    const dates = getWeekDates(parseDateKey('2026-12-23'));
    expect(dates.map(formatDateKey)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
    ]);
  });

  test('week navigation crosses month and year boundaries', () => {
    const friday = parseDateKey('2027-01-01');
    expect(formatDateKey(addCalendarDays(friday, -7))).toBe('2026-12-25');
    expect(formatDateKey(addCalendarDays(friday, 7))).toBe('2027-01-08');
  });

  test('rejects invalid date keys rather than silently rolling them forward', () => {
    expect(parseDateKey('2026-02-30')).toBeNull();
    expect(parseDateKey('2026-12-21')).toBeInstanceOf(Date);
  });
});
