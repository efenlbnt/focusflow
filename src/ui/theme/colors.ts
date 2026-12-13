// Anlamsal renk token'ları. Bileşenler ham renk yerine yalnızca bu adları kullanır.
// Metin ve vurgu renkleri background/surface üzerinde WCAG AA (4.5:1) sağlayacak şekilde seçildi.

type ColorTokens = {
  /** Ekran zemini. */
  background: string;
  /** Kart, sekme çubuğu, başlık gibi zeminden ayrışan yüzeyler. */
  surface: string;
  /** Sheet, menü gibi yüzeyin de üstünde duran katmanlar. */
  surfaceElevated: string;
  text: string;
  textMuted: string;
  border: string;
  /** Sheet/modal arkasındaki karartma. */
  overlay: string;
  primary: string;
  /** `primary` zemin üzerindeki metin/ikon. */
  onPrimary: string;
  success: string;
  warning: string;
  danger: string;
  /** Pomodoro faz renkleri. */
  phaseFocus: string;
  phaseShortBreak: string;
  phaseLongBreak: string;
};

export const lightColors = {
  background: '#F6F6F3',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  text: '#1B1D22',
  textMuted: '#5A5F69',
  border: '#E1E2DD',
  overlay: 'rgba(16, 24, 40, 0.4)',
  primary: '#4353C9',
  onPrimary: '#FFFFFF',
  success: '#1D7A4D',
  warning: '#8F5200',
  danger: '#BF352E',
  phaseFocus: '#B8443A',
  phaseShortBreak: '#1C7566',
  phaseLongBreak: '#3565AD',
} as const satisfies ColorTokens;

export const darkColors = {
  background: '#0F1115',
  surface: '#181B21',
  surfaceElevated: '#21252D',
  text: '#F2F3F5',
  textMuted: '#A0A6B1',
  border: '#2C313A',
  overlay: 'rgba(0, 0, 0, 0.6)',
  primary: '#8E9BFF',
  onPrimary: '#0F1115',
  success: '#4CC38A',
  warning: '#F0B45A',
  danger: '#FF7A70',
  phaseFocus: '#F08B7C',
  phaseShortBreak: '#4FC7B4',
  phaseLongBreak: '#7FAEF0',
} as const satisfies ColorTokens;

export type ColorToken = keyof typeof lightColors;
export type ThemeColors = Record<ColorToken, string>;
