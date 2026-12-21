import { CATEGORY_BY_SLUG } from '../../constants/categories';
import { getColor } from '../../constants/colors';
import { DEFAULT_OCCASION, getOccasionLabel, OCCASION_PROFILES } from './occasions';

/**
 * Rule-based outfit suggestions built ONLY from the user's own, non-archived items.
 * This is plain logic (category pairing + a colour-harmony table), not AI.
 */

const UNKNOWN_COLOR_SCORE = 0.6;

// keys are the two group names in alphabetical order
const GROUP_PAIR_SCORES = {
  'cool|warm': 0.4,
  'cool|earth': 0.6,
  'bright|cool': 0.65,
  'earth|warm': 0.75,
  'bright|warm': 0.4,
  'bright|earth': 0.45,
  'cool|cool': 0.8,
  'warm|warm': 0.65,
  'earth|earth': 0.8,
  'bright|bright': 0.6,
};

const STYLE_KEYWORDS = {
  casual: ['casual', 'everyday', 'tee', 't shirt', 'jeans', 'sneakers', 'hoodie'],
  'smart casual': ['smart casual', 'chino', 'button down', 'loafers', 'blazer'],
  formal: ['formal', 'suit', 'tailored', 'dress shirt', 'heels', 'gown', 'tuxedo'],
  streetwear: ['streetwear', 'oversized', 'graphic', 'cargo', 'sneaker', 'hoodie'],
  minimal: ['minimal', 'minimalist', 'plain', 'simple'],
  sporty: ['sporty', 'athletic', 'running', 'jogger', 'leggings', 'sportswear'],
  classic: ['classic', 'trench', 'loafers', 'button down', 'tailored'],
  bohemian: ['bohemian', 'boho', 'flowy', 'fringe', 'embroidered'],
  vintage: ['vintage', 'retro', 'corduroy'],
  party: ['party', 'sequin', 'sequined', 'sparkle', 'metallic', 'glitter'],
};

function normalizeTag(tag) {
  return String(tag || '').trim().toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ');
}

function itemStyles(item) {
  const styles = new Set();
  const storedTags = item.styleTags || item.style_tags || [];
  if (Array.isArray(storedTags)) storedTags.forEach((tag) => styles.add(normalizeTag(tag)));

  const text = ` ${[item.name, item.description].filter(Boolean).join(' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  Object.entries(STYLE_KEYWORDS).forEach(([style, keywords]) => {
    if (keywords.some((keyword) => text.includes(` ${keyword} `))) styles.add(style);
  });
  return styles;
}

function stylesForItems(items) {
  const styles = new Set();
  items.forEach((item) => itemStyles(item).forEach((style) => styles.add(style)));
  return styles;
}

function styleScore(styles, preferences, profile) {
  const favoriteStyles = new Set((preferences.styleTags || []).map(normalizeTag));
  let score = 0;
  styles.forEach((style) => {
    if (profile.preferredStyles.includes(style)) score += 0.08;
    if (profile.avoidStyles.includes(style)) score -= 0.14;
    if (favoriteStyles.has(style)) score += 0.08;
  });
  return Math.max(-0.4, Math.min(0.32, score));
}

function colorPreferenceBonus(item, favoriteColors) {
  return item.color && favoriteColors.has(normalizeTag(item.color)) ? 0.08 : 0;
}

/** How well two colour names go together, from 0 (clash) to 1 (great). */
export function colorCompatibility(nameA, nameB) {
  const a = getColor(nameA);
  const b = getColor(nameB);
  if (!a || !b) return UNKNOWN_COLOR_SCORE;

  if (a.group === 'neutral' && b.group === 'neutral') return 1;
  if (a.group === 'neutral' || b.group === 'neutral') {
    const other = a.group === 'neutral' ? b : a;
    return other.group === 'pattern' ? 0.85 : 0.9;
  }
  if (a.group === 'pattern' || b.group === 'pattern') return 0.35;
  if (a.name === b.name) return 0.7;

  const key = [a.group, b.group].sort().join('|');
  return GROUP_PAIR_SCORES[key] ?? UNKNOWN_COLOR_SCORE;
}

export function outfitKey(itemIds) {
  return [...itemIds].sort().join('|');
}

function roleOf(item) {
  return CATEGORY_BY_SLUG[item.categorySlug]?.role || null;
}

function meanPairwise(items) {
  if (items.length < 2) return UNKNOWN_COLOR_SCORE;
  let total = 0;
  let pairs = 0;
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      total += colorCompatibility(items[i].color, items[j].color);
      pairs += 1;
    }
  }
  return total / pairs;
}

function meanAgainst(candidate, items) {
  const total = items.reduce((sum, item) => sum + colorCompatibility(candidate.color, item.color), 0);
  return total / items.length;
}

/** Small deterministic jitter so different seeds give different (but repeatable) orderings. */
function jitter(key, seed) {
  let hash = 2166136261 ^ seed;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 1000) / 1000 * 0.04;
}

function bestMatch(candidates, baseItems, minScore, preferences, favoriteColors, profile) {
  let best = null;
  let bestScore = -1;
  candidates.forEach((candidate) => {
    const colorScore = meanAgainst(candidate, baseItems);
    if (colorScore < minScore) return;
    const score =
      colorScore +
      styleScore(itemStyles(candidate), preferences, profile) +
      colorPreferenceBonus(candidate, favoriteColors) +
      (profile.roleWeights[roleOf(candidate)] || 0);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  });
  return best;
}

function describe(items, flags) {
  const reasons = [];
  const known = items.filter((item) => getColor(item.color));
  const allNeutral = known.length > 0 && known.every((item) => getColor(item.color).group === 'neutral');
  const harmony = meanPairwise(items);

  if (allNeutral && known.length === items.length) {
    reasons.push('Neutral colours that go with everything');
  } else if (harmony >= 0.75) {
    reasons.push('Colours that sit well together');
  } else if (known.length < items.length) {
    reasons.push('Add colours to your items for sharper colour matching');
  }
  if (flags.hasShoes) reasons.push('Complete look with shoes');
  if (flags.hasOuter) reasons.push('Layered with outerwear');
  if (flags.favorites > 0) {
    reasons.push(flags.favorites === 1 ? 'Includes a favourite piece' : 'Includes your favourite pieces');
  }
  if (flags.fresh > 0) reasons.push('Uses pieces not in any saved outfit yet');
  if (flags.favoriteColor) reasons.push('Features one of your favourite colours');
  if (flags.personalStyleMatch) reasons.push('Matches your saved style preferences');
  return reasons.slice(0, 3);
}

function suggestedName(items) {
  const main = items.slice(0, 2).map((item) => item.name).join(' + ');
  return main.length > 80 ? `${main.slice(0, 77)}...` : main;
}

/**
 * Builds up to `limit` suggestions.
 * @param {Array} items         wardrobe items (shape from services/wardrobe mapItemRow)
 * @param {object} options
 *   outfits      saved outfits ({ itemIds }) - duplicates are skipped, unused items get a boost
 *   preferences  { favoriteColors: string[], styleTags: string[] }
 *   occasion     one of the ids exported by ./occasions
 *   excludeKeys  previously displayed combination keys, for alternative suggestions
 *   limit        how many suggestions to return (default 6)
 *   seed         number; change it to get a different (deterministic) selection
 */
export function buildSuggestions(
  items,
  {
    outfits = [],
    preferences = {},
    occasion = DEFAULT_OCCASION,
    excludeKeys = [],
    limit = 6,
    seed = 0,
  } = {},
) {
  const active = items.filter((item) => !item.isArchived);
  const profile = OCCASION_PROFILES[occasion] || OCCASION_PROFILES[DEFAULT_OCCASION];
  const occasionLabel = getOccasionLabel(occasion);
  const byRole = { top: [], bottom: [], dress: [], outer: [], shoes: [], bag: [], accessory: [] };
  active.forEach((item) => {
    const role = roleOf(item);
    if (role && byRole[role]) byRole[role].push(item);
  });

  const savedKeys = new Set(outfits.map((outfit) => outfitKey(outfit.itemIds || [])));
  const excludedKeys = new Set(excludeKeys);
  const usedInOutfits = new Set(outfits.flatMap((outfit) => outfit.itemIds || []));
  const favoriteColors = new Set(
    (preferences.favoriteColors || []).map(normalizeTag),
  );

  // 1) base looks: top + bottom, or a dress
  const bases = [];
  byRole.top.forEach((top) => {
    byRole.bottom.forEach((bottom) => bases.push([top, bottom]));
  });
  byRole.dress.forEach((dress) => bases.push([dress]));

  const rankedBases = bases
    .map((base) => ({
      base,
      rank:
        (base.length === 1 ? 0.8 : meanPairwise(base)) +
        styleScore(stylesForItems(base), preferences, profile) +
        (base[0].categorySlug === 'dresses' ? profile.dressBonus || 0 : profile.separatesBonus || 0) +
        jitter(outfitKey(base.map((i) => i.id)), seed),
    }))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 80);

  // 2) complete each base with shoes / outerwear / bag / accessory
  const candidates = [];
  rankedBases.forEach(({ base }) => {
    const chosen = [...base];
    const shoes = bestMatch(byRole.shoes, chosen, 0.5, preferences, favoriteColors, profile);
    if (shoes) chosen.push(shoes);
    const outer = bestMatch(byRole.outer, chosen, 0.7, preferences, favoriteColors, profile);
    if (outer) chosen.push(outer);
    const bag = bestMatch(byRole.bag, chosen, 0.6, preferences, favoriteColors, profile);
    if (bag) chosen.push(bag);
    const accessory = bestMatch(byRole.accessory, chosen, 0.6, preferences, favoriteColors, profile);
    if (accessory) chosen.push(accessory);

    if (chosen.length < 2) return; // a dress on its own is not an outfit
    if (profile.requiresShoes && !shoes) return;

    const outfitStyles = stylesForItems(chosen);
    const hasPreferredStyle = [...outfitStyles].some((style) => profile.preferredStyles.includes(style));
    const hasAvoidedStyle = [...outfitStyles].some((style) => profile.avoidStyles.includes(style));
    if (hasAvoidedStyle && !hasPreferredStyle) return;

    const ids = chosen.map((item) => item.id);
    const key = outfitKey(ids);
    if (savedKeys.has(key) || excludedKeys.has(key)) return;

    const favorites = chosen.filter((item) => item.isFavorite).length;
    const fresh = chosen.filter((item) => !usedInOutfits.has(item.id)).length;
    const favoriteColor = chosen.some((item) => item.color && favoriteColors.has(normalizeTag(item.color)));
    const personalStyleMatch = [...outfitStyles].some((style) =>
      (preferences.styleTags || []).map(normalizeTag).includes(style),
    );
    const flags = {
      hasShoes: Boolean(shoes),
      hasOuter: Boolean(outer),
      favorites,
      fresh,
      favoriteColor,
      personalStyleMatch,
    };

    const score =
      meanPairwise(chosen) +
      (shoes ? 0.12 : 0) +
      (outer ? 0.05 : 0) +
      (bag || accessory ? 0.03 : 0) +
      [...outfitStyles].reduce((total, style) => total + styleScore(new Set([style]), preferences, profile), 0) +
      Object.keys(profile.roleWeights).reduce(
        (total, role) => total + (chosen.some((item) => roleOf(item) === role) ? profile.roleWeights[role] : 0),
        0,
      ) +
      (base[0].categorySlug === 'dresses' ? profile.dressBonus || 0 : profile.separatesBonus || 0) +
      Math.min(favorites, 2) * 0.04 +
      Math.min(fresh, 2) * 0.04 +
      (favoriteColor ? 0.05 : 0) +
      (personalStyleMatch ? 0.08 : 0) +
      jitter(key, seed);

    candidates.push({
      key,
      itemIds: ids,
      items: chosen,
      name: suggestedName(chosen),
      occasion,
      occasionLabel,
      score,
      reasons: describe(chosen, flags),
    });
  });

  candidates.sort((a, b) => b.score - a.score);

  // 3) keep the list varied: an item may appear in at most two suggestions
  const usage = new Map();
  const picked = [];
  for (const candidate of candidates) {
    if (picked.length >= limit) break;
    if (candidate.itemIds.some((id) => (usage.get(id) || 0) >= 2)) continue;
    candidate.itemIds.forEach((id) => usage.set(id, (usage.get(id) || 0) + 1));
    picked.push(candidate);
  }
  return picked;
}

/** Tells the user what is missing so that suggestions become possible / better. */
export function getWardrobeGaps(items, occasion = DEFAULT_OCCASION) {
  const active = items.filter((item) => !item.isArchived);
  const has = (slug) => active.some((item) => item.categorySlug === slug);
  const gaps = [];
  const profile = OCCASION_PROFILES[occasion] || OCCASION_PROFILES[DEFAULT_OCCASION];
  const hasTops = has('tops');
  const hasBottoms = has('bottoms');
  const hasDresses = has('dresses');

  if (!hasDresses && !(hasTops && hasBottoms)) {
    if (!hasTops) gaps.push('Add a top');
    if (!hasBottoms) gaps.push('Add bottoms (or a dress)');
  }
  if (!has('shoes')) {
    gaps.push(profile.requiresShoes ? `Add shoes for ${getOccasionLabel(occasion).toLowerCase()} looks` : 'Add shoes to complete looks');
  }
  return gaps;
}
