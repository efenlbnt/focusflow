/** @jest-environment node */
import Storage from 'expo-sqlite/kv-store';

import { DEFAULT_TIMER_CONFIG } from '@/features/timer/timerMachine';
import {
  clampSetting,
  DEFAULT_SETTINGS,
  pickSettingsValues,
  toTimerConfig,
  useSettingsStore,
} from '@/features/settings';

const store = () => useSettingsStore.getState();

beforeEach(() => store().resetToDefaults());

describe('varsayılanlar ve sıfırlama', () => {
  it('varsayılan değerlerle başlar', () => {
    expect(pickSettingsValues(store())).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.reminderTime).toEqual({ hour: 20, minute: 0 });
  });

  it('resetToDefaults değişiklikleri geri alır', () => {
    store().setFocusMinutes(50);
    store().setTheme('dark');
    store().setReminderTime({ hour: 7, minute: 30 });
    store().resetToDefaults();
    expect(pickSettingsValues(store())).toEqual(DEFAULT_SETTINGS);
  });
});

describe('clampSetting', () => {
  it.each([
    ['focusMinutes', 0, 1],
    ['focusMinutes', 500, 120],
    ['shortBreakMinutes', 99, 30],
    ['longBreakMinutes', -3, 1],
    ['longBreakMinutes', 61, 60],
    ['longBreakInterval', 1, 2],
    ['longBreakInterval', 9, 8],
    ['focusMinutes', 25.6, 26],
    ['focusMinutes', Number.NaN, 1],
  ] as const)('%s %s -> %s', (key, value, expected) => {
    expect(clampSetting(key, value)).toBe(expected);
  });
});

describe("setter'lar", () => {
  it("süre setter'ları sınıra kıstırır", () => {
    store().setFocusMinutes(1000);
    store().setShortBreakMinutes(0);
    store().setLongBreakMinutes(100);
    store().setLongBreakInterval(1);
    expect(store()).toMatchObject({
      focusMinutes: 120,
      shortBreakMinutes: 1,
      longBreakMinutes: 60,
      longBreakInterval: 2,
    });
  });

  it("diğer setter'lar değeri olduğu gibi yazar", () => {
    store().setAutoStartNext(true);
    store().setSoundEnabled(false);
    store().setHapticsEnabled(false);
    store().setLanguage('en');
    store().setReminderEnabled(true);
    store().setOnboardingCompleted(true);
    expect(store()).toMatchObject({
      autoStartNext: true,
      soundEnabled: false,
      hapticsEnabled: false,
      language: 'en',
      reminderEnabled: true,
      onboardingCompleted: true,
    });
  });

  it('applyValues değerleri uygular ve süreleri kıstırır', () => {
    store().applyValues({ ...DEFAULT_SETTINGS, theme: 'light', focusMinutes: 999 });
    expect(store().theme).toBe('light');
    expect(store().focusMinutes).toBe(120);
  });
});

describe('toTimerConfig', () => {
  it('varsayılanlar zamanlayıcı varsayılanına eşittir', () => {
    expect(toTimerConfig(DEFAULT_SETTINGS)).toEqual(DEFAULT_TIMER_CONFIG);
  });

  it('dakikayı saniyeye çevirir', () => {
    expect(
      toTimerConfig({
        focusMinutes: 50,
        shortBreakMinutes: 10,
        longBreakMinutes: 30,
        longBreakInterval: 3,
      }),
    ).toEqual({ focusSec: 3000, shortBreakSec: 600, longBreakSec: 1800, longBreakInterval: 3 });
  });
});

describe('kalıcılık', () => {
  it('değişiklikler kv deposuna yazılır, eylemler yazılmaz', async () => {
    store().setFocusMinutes(40);
    const saved = JSON.parse((await Storage.getItem('settings')) as string);
    expect(saved.version).toBe(1);
    expect(saved.state).toEqual({ ...DEFAULT_SETTINGS, focusMinutes: 40 });
  });

  it('rehydrate kayıtlı değerleri geri getirir', async () => {
    await Storage.setItem(
      'settings',
      JSON.stringify({
        state: { ...DEFAULT_SETTINGS, theme: 'dark', focusMinutes: 45 },
        version: 1,
      }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(store().theme).toBe('dark');
    expect(store().focusMinutes).toBe(45);
    expect(typeof store().setTheme).toBe('function');
  });
});
