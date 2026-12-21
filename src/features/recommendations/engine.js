import { CATEGORY_BY_SLUG } from '../../constants/categories';
import { getColor } from '../../constants/colors';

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

function bestMatch(candidates, baseItems, minScore) {
  let best = null;
  let bestScore = -1;
  candidates.forEach((candidate) => {
    const score = meanAgainst(candidate, baseItems);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  });
  return best && bestScore >= minScore ? best : null;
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
 *   preferences  { favoriteColors: string[] }
 *   limit        how many suggestions to return (default 6)
 *   seed         number; change it to get a different (deterministic) selection
 */
export function buildSuggestions(items, { outfits = [], preferences = {}, limit = 6, seed = 0 } = {}) {
  const active = items.filter((item) => !item.isArchived);
  const byRole = { top: [], bottom: [], dress: [], outer: [], shoes: [], bag: [], accessory: [] };
  active.forEach((item) => {
    const role = roleOf(item);
    if (role && byRole[role]) byRole[role].push(item);
  });

  const savedKeys = new Set(outfits.map((outfit) => outfitKey(outfit.itemIds)));
  const usedInOutfits = new Set(outfits.flatMap((outfit) => outfit.itemIds));
  const favoriteColors = new Set(
    (preferences.favoriteColors || []).map((color) => String(color).toLowerCase()),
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
      rank: (base.length === 1 ? 0.8 : meanPairwise(base)) + jitter(outfitKey(base.map((i) => i.id)), seed),
    }))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 80);

  // 2) complete each base with shoes / outerwear / bag / accessory
  const candidates = [];
  rankedBases.forEach(({ base }) => {
    const chosen = [...base];
    const shoes = bestMatch(byRole.shoes, chosen, 0.5);
    if (shoes) chosen.push(shoes);
    const outer = bestMatch(byRole.outer, chosen, 0.7);
    if (outer) chosen.push(outer);
    const bag = bestMatch(byRole.bag, chosen, 0.6);
    if (bag) chosen.push(bag);
    const accessory = bestMatch(byRole.accessory, chosen, 0.6);
    if (accessory) chosen.push(accessory);

    if (chosen.length < 2) return; // a dress on its own is not an outfit
    const ids = chosen.map((item) => item.id);
    const key = outfitKey(ids);
    if (savedKeys.has(key)) return;

    const favorites = chosen.filter((item) => item.isFavorite).length;
    const fresh = chosen.filter((item) => !usedInOutfits.has(item.id)).length;
    const favoriteColor = chosen.some((item) => item.color && favoriteColors.has(item.color.toLowerCase()));
    const flags = {
      hasShoes: Boolean(shoes),
      hasOuter: Boolean(outer),
      favorites,
      fresh,
      favoriteColor,
    };

    const score =
      meanPairwise(chosen) +
      (shoes ? 0.12 : 0) +
      (outer ? 0.05 : 0) +
      (bag || accessory ? 0.03 : 0) +
      Math.min(favorites, 2) * 0.04 +
      Math.min(fresh, 2) * 0.04 +
      (favoriteColor ? 0.05 : 0) +
      jitter(key, seed);

    candidates.push({
      key,
      itemIds: ids,
      items: chosen,
      name: suggestedName(chosen),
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
export function getWardrobeGaps(items) {
  const active = items.filter((item) => !item.isArchived);
  const has = (slug) => active.some((item) => item.categorySlug === slug);
  const gaps = [];
  const hasTops = has('tops');
  const hasBottoms = has('bottoms');
  const hasDresses = has('dresses');

  if (!hasDresses && !(hasTops && hasBottoms)) {
    if (!hasTops) gaps.push('Add a top');
    if (!hasBottoms) gaps.push('Add bottoms (or a dress)');
  }
  if (!has('shoes')) gaps.push('Add shoes to complete looks');
  return gaps;
}
