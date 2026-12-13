import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { TimerConfig } from '@/features/timer/timerMachine';
import type { ThemePreference } from '@/ui/theme';

export type LanguagePreference = 'system' | 'tr' | 'en';
export interface ReminderTime {
  hour: number;
  minute: number;
}

/** Kalıcı ve yedeğe giren ayar değerleri (eylemler hariç). */
export interface SettingsValues {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartNext: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  theme: ThemePreference;
  language: LanguagePreference;
  reminderEnabled: boolean;
  reminderTime: ReminderTime;
  onboardingCompleted: boolean;
}

export const DEFAULT_SETTINGS: SettingsValues = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartNext: false,
  soundEnabled: true,
  hapticsEnabled: true,
  theme: 'system',
  language: 'system',
  reminderEnabled: false,
  reminderTime: { hour: 20, minute: 0 },
  onboardingCompleted: false,
};

export const SETTING_LIMITS = {
  focusMinutes: { min: 1, max: 120 },
  shortBreakMinutes: { min: 1, max: 30 },
  longBreakMinutes: { min: 1, max: 60 },
  longBreakInterval: { min: 2, max: 8 },
} as const;

type LimitedSetting = keyof typeof SETTING_LIMITS;

/** Değeri ayarın sınırlarına kıstırır; tam sayıya yuvarlar, sayı değilse alt sınırı döndürür. */
export function clampSetting(key: LimitedSetting, value: number): number {
  const { min, max } = SETTING_LIMITS[key];
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Dakika tabanlı ayarları zamanlayıcının saniye tabanlı config'ine çevirir. */
export function toTimerConfig(
  settings: Pick<
    SettingsValues,
    'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'longBreakInterval'
  >,
): TimerConfig {
  return {
    focusSec: settings.focusMinutes * 60,
    shortBreakSec: settings.shortBreakMinutes * 60,
    longBreakSec: settings.longBreakMinutes * 60,
    longBreakInterval: settings.longBreakInterval,
  };
}

export interface SettingsStore extends SettingsValues {
  setFocusMinutes: (value: number) => void;
  setShortBreakMinutes: (value: number) => void;
  setLongBreakMinutes: (value: number) => void;
  setLongBreakInterval: (value: number) => void;
  setAutoStartNext: (value: boolean) => void;
  setSoundEnabled: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  setTheme: (value: ThemePreference) => void;
  setLanguage: (value: LanguagePreference) => void;
  setReminderEnabled: (value: boolean) => void;
  setReminderTime: (value: ReminderTime) => void;
  setOnboardingCompleted: (value: boolean) => void;
  /** Yedekten geri yüklemede tüm değerleri tek seferde uygular (süreler sınırlara kıstırılır). */
  applyValues: (values: SettingsValues) => void;
  resetToDefaults: () => void;
}

/** Store durumundan yalnızca değer alanlarını (eylemsiz) ayıklar. */
export function pickSettingsValues(state: SettingsValues): SettingsValues {
  return {
    focusMinutes: state.focusMinutes,
    shortBreakMinutes: state.shortBreakMinutes,
    longBreakMinutes: state.longBreakMinutes,
    longBreakInterval: state.longBreakInterval,
    autoStartNext: state.autoStartNext,
    soundEnabled: state.soundEnabled,
    hapticsEnabled: state.hapticsEnabled,
    theme: state.theme,
    language: state.language,
    reminderEnabled: state.reminderEnabled,
    reminderTime: { ...state.reminderTime },
    onboardingCompleted: state.onboardingCompleted,
  };
}

export const useSettingsStore = create<SettingsStore>()(
  persist<SettingsStore, [], [], SettingsValues>(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setFocusMinutes: (v) => set({ focusMinutes: clampSetting('focusMinutes', v) }),
      setShortBreakMinutes: (v) => set({ shortBreakMinutes: clampSetting('shortBreakMinutes', v) }),
      setLongBreakMinutes: (v) => set({ longBreakMinutes: clampSetting('longBreakMinutes', v) }),
      setLongBreakInterval: (v) => set({ longBreakInterval: clampSetting('longBreakInterval', v) }),
      setAutoStartNext: (v) => set({ autoStartNext: v }),
      setSoundEnabled: (v) => set({ soundEnabled: v }),
      setHapticsEnabled: (v) => set({ hapticsEnabled: v }),
      setTheme: (v) => set({ theme: v }),
      setLanguage: (v) => set({ language: v }),
      setReminderEnabled: (v) => set({ reminderEnabled: v }),
      setReminderTime: (v) => set({ reminderTime: v }),
      setOnboardingCompleted: (v) => set({ onboardingCompleted: v }),
      applyValues: (values) =>
        set({
          ...pickSettingsValues(values),
          focusMinutes: clampSetting('focusMinutes', values.focusMinutes),
          shortBreakMinutes: clampSetting('shortBreakMinutes', values.shortBreakMinutes),
          longBreakMinutes: clampSetting('longBreakMinutes', values.longBreakMinutes),
          longBreakInterval: clampSetting('longBreakInterval', values.longBreakInterval),
        }),
      resetToDefaults: () => set(pickSettingsValues(DEFAULT_SETTINGS)),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => Storage),
      version: 1,
      partialize: pickSettingsValues,
    },
  ),
);
