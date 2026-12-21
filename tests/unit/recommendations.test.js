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

  test('excludes combinations already shown when generating alternatives', () => {
    const small = [
      mk('t1', 'tops', 'White'),
      mk('t2', 'tops', 'Blue'),
      mk('b1', 'bottoms', 'Black'),
    ];
    const first = buildSuggestions(small, { limit: 1, seed: 1 });
    const alternatives = buildSuggestions(small, {
      excludeKeys: first.map((suggestion) => suggestion.key),
      limit: 1,
      seed: 2,
    });

    expect(alternatives).toHaveLength(1);
    expect(alternatives[0].key).not.toBe(first[0].key);
  });

  test('formal occasions only suggest combinations that include shoes', () => {
    const formalCloset = [
      mk('shirt', 'tops', 'White', { name: 'Formal shirt' }),
      mk('trousers', 'bottoms', 'Black', { name: 'Formal trousers' }),
    ];
    expect(buildSuggestions(formalCloset, { occasion: 'formal_event' })).toEqual([]);
    expect(getWardrobeGaps(formalCloset, 'formal_event')).toContain(
      'Add shoes for formal event looks',
    );

    const withShoes = [...formalCloset, mk('shoes', 'shoes', 'Black', { name: 'Formal shoes' })];
    const suggestions = buildSuggestions(withShoes, { occasion: 'formal_event' });
    expect(suggestions.length).toBeGreaterThan(0);
    suggestions.forEach((suggestion) => expect(suggestion.itemIds).toContain('shoes'));
    expect(suggestions[0].occasionLabel).toBe('Formal event');
  });

  test('saved style preferences improve matching recommendations', () => {
    const closet = [
      mk('shirt', 'tops', 'White', { name: 'Plain shirt' }),
      mk('formal-trousers', 'bottoms', 'Black', { name: 'Formal trousers' }),
      mk('sporty-joggers', 'bottoms', 'Black', { name: 'Sporty joggers' }),
    ];
    const withoutPreference = buildSuggestions(closet, {
      occasion: 'everyday_wear',
      limit: 1,
      seed: 1,
    });
    const withPreference = buildSuggestions(closet, {
      occasion: 'everyday_wear',
      preferences: { styleTags: ['Formal'] },
      limit: 1,
      seed: 1,
    });

    expect(withoutPreference[0].itemIds).toContain('sporty-joggers');
    expect(withPreference[0].itemIds).toContain('formal-trousers');
    expect(withPreference[0].reasons).toContain('Matches your saved style preferences');
  });

  test('favourite colours influence which compatible pieces are selected', () => {
    const closet = [
      mk('red-top', 'tops', 'Red'),
      mk('blue-top', 'tops', 'Blue'),
      mk('bottoms', 'bottoms', 'Black'),
    ];
    const suggestions = buildSuggestions(closet, {
      preferences: { favoriteColors: [' red '] },
      limit: 1,
      seed: 2,
    });

    expect(suggestions[0].itemIds).toContain('red-top');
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
