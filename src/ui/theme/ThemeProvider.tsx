import { createContext, use, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { darkColors, lightColors, type ThemeColors } from './colors';
import { darkShadows, lightShadows, radius, spacing, type ThemeShadows } from './layout';
import { typography } from './typography';

export type ThemeScheme = 'light' | 'dark';
export type ThemePreference = 'system' | ThemeScheme;

export type Theme = {
  colors: ThemeColors;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  shadows: ThemeShadows;
  /** Etkin şema (`preference` 'system' ise cihaz temasından çözülür). */
  scheme: ThemeScheme;
  preference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<Theme | null>(null);

// Tercih şimdilik bellek içinde tutulur; kalıcılık adım 07'deki ayarlar store'u ile gelecek.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setThemePreference] = useState<ThemePreference>('system');

  const scheme: ThemeScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const isDark = scheme === 'dark';

  const theme: Theme = {
    colors: isDark ? darkColors : lightColors,
    typography,
    spacing,
    radius,
    shadows: isDark ? darkShadows : lightShadows,
    scheme,
    preference,
    setThemePreference,
  };

  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) {
    throw new Error('useTheme, ThemeProvider içinde kullanılmalıdır.');
  }
  return theme;
}
