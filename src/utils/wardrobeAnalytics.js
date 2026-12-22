import { addCalendarDays, formatDateKey, parseDateKey } from './calendar';
import { buildDashboardStats } from './dashboard';

function compareUsage(a, b) {
  return b.wearCount - a.wearCount || a.name.localeCompare(b.name);
}

function compareLeastUsage(a, b) {
  return a.wearCount - b.wearCount || a.name.localeCompare(b.name);
}

export function buildWardrobeAnalytics({
  items = [],
  outfits = [],
  plans = [],
  wears = [],
  today = formatDateKey(new Date()),
}) {
  const dashboard = buildDashboardStats(items, outfits);
  const activeItems = items.filter((item) => !item.isArchived);
  const activeById = Object.fromEntries(activeItems.map((item) => [item.id, item]));
  const itemCounts = new Map(activeItems.map((item) => [item.id, 0]));
  const lastWorn = new Map();
  const colorCounts = new Map();
  const outfitById = Object.fromEntries(outfits.map((outfit) => [outfit.id, outfit]));
  const outfitEvents = new Set();
  const outfitCounts = new Map();

  wears.forEach((wear) => {
    const item = activeById[wear.itemId];
    if (item) {
      itemCounts.set(item.id, itemCounts.get(item.id) + 1);
      const previous = lastWorn.get(item.id);
      if (!previous || wear.wornOn > previous) lastWorn.set(item.id, wear.wornOn);

      const color = item.color?.trim();
      if (color) {
        const key = color.toLowerCase();
        const current = colorCounts.get(key) || { color, count: 0 };
        current.count += 1;
        colorCounts.set(key, current);
      }
    }

    const eventKey = `${wear.outfitId}:${wear.wornOn}`;
    if (!outfitEvents.has(eventKey)) {
      outfitEvents.add(eventKey);
      outfitCounts.set(wear.outfitId, (outfitCounts.get(wear.outfitId) || 0) + 1);
    }
  });

  const itemUsage = activeItems.map((item) => ({
    ...item,
    wearCount: itemCounts.get(item.id) || 0,
    lastWornOn: lastWorn.get(item.id) || null,
  }));
  const hasWearData = outfitEvents.size > 0;
  const cutoffDate = formatDateKey(addCalendarDays(parseDateKey(today), -29));
  const outfitUsage = [...outfitCounts.entries()]
    .map(([outfitId, wearCount]) => ({
      outfit: outfitById[outfitId],
      wearCount,
    }))
    .filter((entry) => entry.outfit)
    .sort((a, b) => b.wearCount - a.wearCount || a.outfit.name.localeCompare(b.outfit.name));

  return {
    totalClothingItems: items.length,
    activeItemCount: dashboard.totalItems,
    archivedItemCount: dashboard.archivedItems,
    categoryCounts: dashboard.categoryCounts,
    savedOutfitCount: dashboard.outfitCount,
    plannedOutfitCount: plans.length,
    favoriteCount: dashboard.favoriteCount,
    hasWearData,
    wearEventCount: outfitEvents.size,
    mostWornItems: itemUsage.filter((item) => item.wearCount > 0).sort(compareUsage).slice(0, 3),
    leastWornItems: hasWearData ? [...itemUsage].sort(compareLeastUsage).slice(0, 3) : [],
    mostWornColors: [...colorCounts.values()]
      .sort((a, b) => b.count - a.count || a.color.localeCompare(b.color))
      .slice(0, 3),
    mostWornOutfits: outfitUsage.slice(0, 3),
    notLoggedRecently: hasWearData
      ? itemUsage.filter((item) => !item.lastWornOn || item.lastWornOn < cutoffDate)
      : [],
  };
}
