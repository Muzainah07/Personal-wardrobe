/**
 * Colours a user can tag an item with. `group` drives the colour-compatibility
 * rules in the recommendation engine:
 *  - neutral: goes with everything
 *  - earth / cool / warm / bright: simple harmony groups
 */
export const ITEM_COLORS = [
  { name: 'Black', hex: '#1E1D2B', group: 'neutral' },
  { name: 'White', hex: '#FFFFFF', group: 'neutral' },
  { name: 'Grey', hex: '#9A98A8', group: 'neutral' },
  { name: 'Beige', hex: '#D9C5A3', group: 'neutral' },
  { name: 'Cream', hex: '#F4EBD6', group: 'neutral' },
  { name: 'Denim', hex: '#4A6FA5', group: 'neutral' },
  { name: 'Navy', hex: '#1F2A56', group: 'cool' },
  { name: 'Blue', hex: '#3A7BD5', group: 'cool' },
  { name: 'Teal', hex: '#2A9D8F', group: 'cool' },
  { name: 'Green', hex: '#4C9A5E', group: 'earth' },
  { name: 'Olive', hex: '#7A7F3A', group: 'earth' },
  { name: 'Brown', hex: '#7B5238', group: 'earth' },
  { name: 'Tan', hex: '#B98B5E', group: 'earth' },
  { name: 'Yellow', hex: '#F2C94C', group: 'warm' },
  { name: 'Orange', hex: '#F2994A', group: 'warm' },
  { name: 'Red', hex: '#D64545', group: 'warm' },
  { name: 'Burgundy', hex: '#7A1F3D', group: 'warm' },
  { name: 'Pink', hex: '#F2A1C0', group: 'bright' },
  { name: 'Purple', hex: '#8E5CC8', group: 'bright' },
  { name: 'Lavender', hex: '#B8B0E6', group: 'bright' },
  { name: 'Multicolor', hex: null, group: 'pattern' },
];

export const COLOR_BY_NAME = Object.fromEntries(
  ITEM_COLORS.map((c) => [c.name.toLowerCase(), c]),
);

export function getColor(name) {
  if (!name) return null;
  return COLOR_BY_NAME[String(name).trim().toLowerCase()] || null;
}

/** Hex for a colour name, or null (unknown / multicolor). */
export function getColorHex(name) {
  return getColor(name)?.hex || null;
}
