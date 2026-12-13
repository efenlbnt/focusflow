import type { ViewStyle } from 'react-native';

// 4/8 boşluk ızgarası.
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const satisfies Record<string, number>;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const satisfies Record<string, number>;

type ShadowStyle = Required<Pick<ViewStyle, 'boxShadow'>>;
type ShadowTokens = Record<'sm' | 'md' | 'lg', ShadowStyle>;

// Koyu temada gölge zeminde kaybolduğu için opaklık daha yüksek;
// asıl katman ayrımını `surfaceElevated` rengi verir.
export const lightShadows = {
  sm: { boxShadow: '0 1 2 rgba(16, 24, 40, 0.06)' },
  md: { boxShadow: '0 4 12 rgba(16, 24, 40, 0.08)' },
  lg: { boxShadow: '0 12 32 rgba(16, 24, 40, 0.12)' },
} as const satisfies ShadowTokens;

export const darkShadows = {
  sm: { boxShadow: '0 1 2 rgba(0, 0, 0, 0.3)' },
  md: { boxShadow: '0 4 12 rgba(0, 0, 0, 0.4)' },
  lg: { boxShadow: '0 12 32 rgba(0, 0, 0, 0.5)' },
} as const satisfies ShadowTokens;

export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radius;
export type ShadowToken = keyof typeof lightShadows;
export type ThemeShadows = ShadowTokens;
