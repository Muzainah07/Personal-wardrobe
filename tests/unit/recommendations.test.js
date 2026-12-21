import { buildSuggestions, colorCompatibility, getWardrobeGaps, outfitKey } from '../../src/features/recommendations/engine';

const mk = (id, slug, color, extra = {}) => ({
  id, name: id, categorySlug: slug, color, isFavorite: false, isArchived: false, createdAt: '2026-01-01', ...extra,
});

describe('colorCompatibility', () => {
  test('neutrals match everything', () => {
    expect(colorCompatibility('Black', 'Red')).toBeGreaterThanOrEqual(0.9);
    expect(colorCompatibility('Black', 'White')).toBe(1);
  });
  test('clashes score lower; unknown is middling', () => {
    expect(colorCompatibility('Red', 'Pink')).toBeLessThan(0.5);
    expect(colorCompatibility('Navy', 'Blue')).toBeGreaterThan(colorCompatibility('Blue', 'Orange'));
    expect(colorCompatibility(null, 'Red')).toBe(0.6);
  });
});

describe('buildSuggestions', () => {
  const wardrobe = [
    mk('t1', 'tops', 'White'), mk('t2', 'tops', 'Red'),
    mk('b1', 'bottoms', 'Black'), mk('b2', 'bottoms', 'Denim'),
    mk('s1', 'shoes', 'Black'), mk('o1', 'outerwear', 'Beige'),
    mk('d1', 'dresses', 'Navy'),
  ];

  test('uses only the given items and valid roles', () => {
    const out = buildSuggestions(wardrobe, { limit: 5 });
    expect(out.length).toBeGreaterThan(0);
    const ids = new Set(wardrobe.map((i) => i.id));
    out.forEach((s) => {
      s.itemIds.forEach((id) => expect(ids.has(id)).toBe(true));
      expect(new Set(s.itemIds).size).toBe(s.itemIds.length);
      expect(s.itemIds.length).toBeGreaterThanOrEqual(2);
      const slugs = s.items.map((i) => i.categorySlug);
      expect(slugs.includes('dresses') || (slugs.includes('tops') && slugs.includes('bottoms'))).toBe(true);
    });
  });

  test('ignores archived items', () => {
    const only = [mk('t1', 'tops', 'White'), mk('b1', 'bottoms', 'Black', { isArchived: true })];
    expect(buildSuggestions(only)).toEqual([]);
  });

  test('a lone dress is not an outfit, dress + shoes is', () => {
    expect(buildSuggestions([mk('d', 'dresses', 'Navy')])).toEqual([]);
    expect(buildSuggestions([mk('d', 'dresses', 'Navy'), mk('s', 'shoes', 'White')]).length).toBe(1);
  });

  test('skips combinations that are already saved outfits', () => {
    const small = [mk('t1', 'tops', 'White'), mk('b1', 'bottoms', 'Black')];
    const saved = [{ itemIds: ['b1', 't1'] }];
    expect(buildSuggestions(small, { outfits: saved })).toEqual([]);
    expect(outfitKey(['b', 'a'])).toBe(outfitKey(['a', 'b']));
  });

  test('is deterministic per seed', () => {
    const a = buildSuggestions(wardrobe, { seed: 3 }).map((s) => s.key);
    const b = buildSuggestions(wardrobe, { seed: 3 }).map((s) => s.key);
    expect(a).toEqual(b);
  });

  test('prefers colours that go together over clashes', () => {
    const w = [mk('t', 'tops', 'Red'), mk('b1', 'bottoms', 'Pink'), mk('b2', 'bottoms', 'Black')];
    expect(buildSuggestions(w, { limit: 1 })[0].itemIds).toContain('b2');
  });
});

describe('getWardrobeGaps', () => {
  test('lists what is missing', () => {
    expect(getWardrobeGaps([])).toEqual(expect.arrayContaining(['Add a top', 'Add shoes to complete looks']));
    expect(getWardrobeGaps([mk('t', 'tops', null), mk('b', 'bottoms', null), mk('s', 'shoes', null)])).toEqual([]);
  });
});
