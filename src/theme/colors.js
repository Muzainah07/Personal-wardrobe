/**
 * Centralized color palette for Personal Wardrobe.
 * Aesthetic: modern, colorful, clean, inclusive fashion-tech.
 */

export const palette = {
  // Primary — Deep Indigo
  indigo900: '#1B1845',
  indigo800: '#242059',
  indigo700: '#2E2A6E', // Primary brand color
  indigo600: '#3D3889',
  indigo500: '#514BA8',
  indigo200: '#C5C1EB',
  indigo100: '#E5E3F6',
  indigo50: '#F2F1FB',

  // Background — Warm Off-White
  offWhite: '#FAF8F5', // Main canvas
  white: '#FFFFFF',    // Elevated cards / sheets
  cream: '#F4F0EA',    // Subtle muted surface
  sand: '#EBE5DC',     // Pressed neutral / skeleton base

  // Secondary — Soft Lavender
  lavender600: '#6E63AD', // Accessible text/icon on light tints
  lavender500: '#8F84CC',
  lavender300: '#B8B0E6',
  lavender200: '#CEC8F2', // Secondary brand color
  lavender100: '#E7E4F9',
  lavender50: '#F4F2FD',

  // Accent — Coral
  coral700: '#B84633',
  coral600: '#D15742',
  coral500: '#E86F5A', // Primary accent
  coral300: '#F2A192',
  coral100: '#FCE2DD',
  coral50: '#FEF2EF',

  // Supporting — Muted Sage
  sage700: '#496354',
  sage600: '#5E7C6B',
  sage500: '#7F9A8A', // Supporting brand color
  sage300: '#B2C5B9',
  sage100: '#E1EAE4',
  sage50: '#F0F5F2',

  // Neutrals (indigo-tinted slate for cohesive warmth)
  ink900: '#1E1D2B',
  ink700: '#3C3A4E',
  ink500: '#5E5B73',
  ink400: '#827F96',
  ink300: '#ABA8BC',
  ink200: '#D5D1CA',
  ink100: '#E6E1D9',
  ink50: '#F2EEE8',

  // Semantic feedback
  success600: '#2E7D5B',
  success100: '#E0F2EA',
  warning600: '#B86E1A',
  warning100: '#FCF0DF',
  error600: '#C43E3E',
  error100: '#FCE5E5',
  info600: '#3A5BA0',
  info100: '#E5ECF8',
};

export const colors = {
  // Brand roles
  primary: palette.indigo700,
  primaryDark: palette.indigo800,
  primaryLight: palette.indigo500,
  primarySoft: palette.indigo100,
  primaryTint: palette.indigo50,
  onPrimary: palette.white,

  secondary: palette.lavender200,
  secondaryDark: palette.lavender600,
  secondaryLight: palette.lavender100,
  secondaryTint: palette.lavender50,
  onSecondary: palette.indigo800,

  accent: palette.coral500,
  accentDark: palette.coral600,
  accentLight: palette.coral300,
  accentSoft: palette.coral100,
  accentTint: palette.coral50,
  onAccent: palette.white,

  supporting: palette.sage500,
  supportingDark: palette.sage600,
  supportingLight: palette.sage300,
  supportingSoft: palette.sage100,
  supportingTint: palette.sage50,
  onSupporting: palette.white,

  // Surfaces & backgrounds
  background: palette.offWhite,
  surface: palette.white,
  surfaceMuted: palette.cream,
  surfacePressed: palette.sand,
  overlay: 'rgba(27, 24, 69, 0.45)',

  // Text
  text: palette.ink900,
  textSecondary: palette.ink500,
  textMuted: palette.ink400,
  textInverse: palette.white,
  textLink: palette.indigo600,

  // Borders & dividers
  border: palette.ink100,
  borderStrong: palette.ink200,
  borderFocus: palette.indigo500,
  divider: palette.ink50,

  // States
  disabledBackground: palette.ink100,
  disabledText: palette.ink400,

  // Semantic feedback
  success: palette.success600,
  successSoft: palette.success100,
  warning: palette.warning600,
  warningSoft: palette.warning100,
  error: palette.error600,
  errorSoft: palette.error100,
  info: palette.info600,
  infoSoft: palette.info100,

  // Raw scale access when needed
  palette,
};
