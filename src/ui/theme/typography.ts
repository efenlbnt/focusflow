import type { TextStyle } from 'react-native';

type TypographyStyle = Required<Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight'>>;

// Sistem yazı tipi kullanılır. Her varyant doğrudan bir Text stiline yayılabilir.
export const typography = {
  display: { fontSize: 48, lineHeight: 56, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const satisfies Record<string, TypographyStyle>;

export type TypographyVariant = keyof typeof typography;
