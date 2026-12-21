export const OCCASIONS = [
  { id: 'university', label: 'University' },
  { id: 'office', label: 'Office' },
  { id: 'casual_outing', label: 'Casual outing' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'party', label: 'Party' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'formal_event', label: 'Formal event' },
  { id: 'everyday_wear', label: 'Everyday wear' },
];

export const DEFAULT_OCCASION = 'everyday_wear';

export const OCCASION_PROFILES = {
  university: {
    preferredStyles: ['casual', 'smart casual', 'streetwear', 'sporty', 'vintage'],
    avoidStyles: ['formal', 'party'],
    roleWeights: { bag: 0.06, shoes: 0.05, outer: 0.02 },
    separatesBonus: 0.04,
  },
  office: {
    preferredStyles: ['smart casual', 'formal', 'classic', 'minimal'],
    avoidStyles: ['sporty', 'streetwear', 'party'],
    roleWeights: { shoes: 0.07, outer: 0.04, bag: 0.03 },
    dressBonus: 0.04,
  },
  casual_outing: {
    preferredStyles: ['casual', 'smart casual', 'bohemian', 'vintage', 'sporty'],
    avoidStyles: ['formal'],
    roleWeights: { shoes: 0.06, bag: 0.03 },
  },
  dinner: {
    preferredStyles: ['smart casual', 'formal', 'classic', 'bohemian'],
    avoidStyles: ['sporty', 'streetwear'],
    roleWeights: { shoes: 0.08, accessory: 0.04, bag: 0.03 },
    dressBonus: 0.07,
  },
  party: {
    preferredStyles: ['party', 'streetwear', 'formal'],
    avoidStyles: ['sporty'],
    roleWeights: { shoes: 0.08, accessory: 0.07, bag: 0.03 },
    dressBonus: 0.08,
  },
  wedding: {
    preferredStyles: ['formal', 'classic', 'bohemian', 'smart casual'],
    avoidStyles: ['sporty', 'streetwear', 'casual'],
    roleWeights: { shoes: 0.1, accessory: 0.06, bag: 0.04 },
    dressBonus: 0.1,
    requiresShoes: true,
  },
  formal_event: {
    preferredStyles: ['formal', 'classic', 'smart casual', 'minimal'],
    avoidStyles: ['sporty', 'streetwear', 'casual', 'party'],
    roleWeights: { shoes: 0.1, accessory: 0.05, bag: 0.03 },
    dressBonus: 0.09,
    requiresShoes: true,
  },
  everyday_wear: {
    preferredStyles: ['casual', 'smart casual', 'minimal', 'classic', 'sporty', 'streetwear', 'vintage'],
    avoidStyles: [],
    roleWeights: { shoes: 0.05, outer: 0.02 },
  },
};

export function getOccasionLabel(occasion) {
  return OCCASIONS.find((option) => option.id === occasion)?.label || 'Everyday wear';
}
