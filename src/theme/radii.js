/**
 * Border radius tokens and component-level aliases.
 */

export const radii = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 9999,
};

export const componentRadii = {
  card: radii.lg,
  cardLarge: radii.xl,
  image: radii.md,
  button: radii.md,
  input: radii.md,
  chip: radii.pill,
  badge: radii.pill,
  modal: radii.xxl,
  avatar: radii.pill,
};
