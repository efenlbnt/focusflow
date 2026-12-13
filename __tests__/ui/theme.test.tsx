import { act, renderHook } from '@testing-library/react-native';

import { darkColors, lightColors, ThemeProvider, useTheme, type ThemeColors } from '@/ui';

// `react-native` index'i `useColorScheme`'i getter ile bu modülden okur; spyOn yerine modül yolu mock'lanır.
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const useColorScheme: jest.Mock<'light' | 'dark' | null> = jest.requireMock(
  'react-native/Libraries/Utilities/useColorScheme',
).default;

beforeEach(() => {
  useColorScheme.mockReturnValue('light');
});

describe('ThemeProvider / useTheme', () => {
  it('varsayılan preference system olur', async () => {
    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.preference).toBe('system');
  });

  it('preference system iken sistem şeması dark ise koyu şema ve koyu palet döner', async () => {
    useColorScheme.mockReturnValue('dark');

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.preference).toBe('system');
    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toBe(darkColors);
  });

  it('preference system iken sistem şeması null ise açık şema ve açık palet döner', async () => {
    useColorScheme.mockReturnValue(null);

    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.preference).toBe('system');
    expect(result.current.scheme).toBe('light');
    expect(result.current.colors).toBe(lightColors);
  });

  it("setThemePreference('dark') sonrası koyu şema ve koyu palet döner", async () => {
    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeProvider });

    await act(async () => {
      result.current.setThemePreference('dark');
    });

    expect(result.current.preference).toBe('dark');
    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toBe(darkColors);
  });

  it("setThemePreference('light') sonrası açık şema ve açık palet döner", async () => {
    const { result } = await renderHook(() => useTheme(), { wrapper: ThemeProvider });

    await act(async () => {
      result.current.setThemePreference('light');
    });

    expect(result.current.scheme).toBe('light');
    expect(result.current.colors).toBe(lightColors);
  });

  it('preference ve onPreferenceChange verilirse kontrollü çalışır', async () => {
    const onPreferenceChange = jest.fn();
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }) => (
        <ThemeProvider preference="dark" onPreferenceChange={onPreferenceChange}>
          {children}
        </ThemeProvider>
      ),
    });

    expect(result.current.scheme).toBe('dark');
    await act(async () => {
      result.current.setThemePreference('light');
    });
    expect(onPreferenceChange).toHaveBeenCalledWith('light');
    expect(result.current.preference).toBe('dark');
  });

  it('sağlayıcı dışında kullanılınca hata fırlatır', async () => {
    // React, render sırasında fırlatılan hatayı konsola da yazar; test çıktısını kirletmesin.
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useTheme())).rejects.toThrow('ThemeProvider');

    consoleError.mockRestore();
  });
});

/** `#RRGGBB` rengin WCAG 2.x göreli parlaklığı. */
function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** İki `#RRGGBB` renk arasındaki WCAG kontrast oranı (1–21). */
function contrastRatio(a: string, b: string): number {
  const [darker, lighter] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => x - y);
  return (lighter + 0.05) / (darker + 0.05);
}

const WCAG_AA = 4.5;

describe('kontrast oranı yardımcı fonksiyonu', () => {
  it('bilinen değerleri doğru hesaplar', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    // WCAG AA sınırındaki bilinen gri: #767676 beyaz üzerinde ≈ 4.54.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });
});

describe.each<[string, ThemeColors]>([
  ['light', lightColors],
  ['dark', darkColors],
])('%s palet kontrastı (WCAG AA ≥ 4.5)', (_name, colors) => {
  it.each([
    ['text', 'background'],
    ['text', 'surface'],
    ['textMuted', 'background'],
    ['textMuted', 'surface'],
    ['onPrimary', 'primary'],
    ['primary', 'background'],
    ['primary', 'surface'],
    ['danger', 'background'],
    ['danger', 'surface'],
    ['phaseFocus', 'background'],
    ['phaseFocus', 'surface'],
    ['phaseShortBreak', 'background'],
    ['phaseShortBreak', 'surface'],
    ['phaseLongBreak', 'background'],
    ['phaseLongBreak', 'surface'],
  ] as const)('%s, %s üzerinde okunur', (foreground, background) => {
    expect(contrastRatio(colors[foreground], colors[background])).toBeGreaterThanOrEqual(WCAG_AA);
  });
});
