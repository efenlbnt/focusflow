import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { ThemeProvider } from '@/ui';

/** Bileşeni `ThemeProvider` içinde render eder (`useTheme` sağlayıcı dışında hata fırlatır). */
export function renderWithTheme(ui: ReactElement) {
  return render(ui, { wrapper: ThemeProvider });
}
