import { Platform } from 'react-native';
import { palette } from './colors';

const shadowTint = palette.indigo900;

/**
 * Cross-platform elevation / shadow presets.
 * Tinted with deep indigo at subtle opacities for a refined fashion-tech feel.
 */
export const shadows = {
  none: Platform.select({
    ios: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
    },
    android: {
      elevation: 0,
    },
    default: {
      boxShadow: 'none',
    },
  }),
  xs: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
    },
    android: {
      elevation: 1,
    },
    default: {
      boxShadow: '0 1px 3px rgba(27, 24, 69, 0.05)',
    },
  }),
  sm: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.07,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {
      boxShadow: '0 2px 6px rgba(27, 24, 69, 0.07)',
    },
  }),
  md: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.09,
      shadowRadius: 12,
    },
    android: {
      elevation: 4,
    },
    default: {
      boxShadow: '0 6px 12px rgba(27, 24, 69, 0.09)',
    },
  }),
  lg: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
    },
    android: {
      elevation: 8,
    },
    default: {
      boxShadow: '0 12px 24px rgba(27, 24, 69, 0.12)',
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
    },
    android: {
      elevation: 10,
    },
    default: {
      boxShadow: '0 10px 20px rgba(27, 24, 69, 0.16)',
    },
  }),
};
