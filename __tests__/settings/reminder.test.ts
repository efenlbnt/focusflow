import {
  enableReminder,
  planReminder,
  startHabitReminder,
  type ReminderSettings,
} from '@/features/settings/reminder';
import { DEFAULT_SETTINGS, useSettingsStore } from '@/features/settings/settingsStore';
import { cancel, ensureNotificationPermission, scheduleDaily } from '@/lib/notifications';

jest.mock('@/lib/notifications', () => ({
  scheduleDaily: jest.fn(async () => 'habit-reminder'),
  cancel: jest.fn(async () => undefined),
  ensureNotificationPermission: jest.fn(async () => true),
}));

const off: ReminderSettings = {
  reminderEnabled: false,
  reminderTime: { hour: 20, minute: 0 },
  language: 'tr',
  soundEnabled: true,
};
const on: ReminderSettings = { ...off, reminderEnabled: true };

describe('planReminder', () => {
  it('ilk senkronda kapalıysa iptal eder, açıksa planlar', () => {
    expect(planReminder(null, off)).toEqual({ action: 'cancel' });
    expect(planReminder(null, on)).toEqual({
      action: 'schedule',
      hour: 20,
      minute: 0,
      sound: true,
    });
  });

  it('açılınca planlar, kapanınca iptal eder, değişmediyse dokunmaz', () => {
    expect(planReminder(off, on)).toEqual({ action: 'schedule', hour: 20, minute: 0, sound: true });
    expect(planReminder(on, off)).toEqual({ action: 'cancel' });
    expect(planReminder(on, { ...on })).toEqual({ action: 'none' });
    expect(planReminder(off, { ...off })).toEqual({ action: 'none' });
  });

  it('açıkken saat ya da dil değişince yeniden planlar', () => {
    expect(planReminder(on, { ...on, reminderTime: { hour: 7, minute: 30 } })).toEqual({
      action: 'schedule',
      hour: 7,
      minute: 30,
      sound: true,
    });
    expect(planReminder(on, { ...on, language: 'en' })).toEqual({
      action: 'schedule',
      hour: 20,
      minute: 0,
      sound: true,
    });
  });

  it('açıkken ses ayarı değişince yeniden planlar', () => {
    expect(planReminder(on, { ...on, soundEnabled: false })).toEqual({
      action: 'schedule',
      hour: 20,
      minute: 0,
      sound: false,
    });
  });
});

describe('startHabitReminder / enableReminder', () => {
  let stop: (() => void) | undefined;
  const flush = () => new Promise((resolve) => setImmediate(resolve));

  beforeEach(() => {
    useSettingsStore.setState({ ...DEFAULT_SETTINGS, language: 'en' });
    jest.clearAllMocks();
  });
  afterEach(() => stop?.());

  it('ayar açılıp saat değişince günlük bildirimi aynı kimlikle yeniden planlar; kapanınca iptal eder', async () => {
    stop = startHabitReminder();
    await flush();
    jest.mocked(cancel).mockClear();

    useSettingsStore.getState().setReminderEnabled(true);
    useSettingsStore.getState().setReminderTime({ hour: 7, minute: 30 });
    await flush();

    expect(scheduleDaily).toHaveBeenCalledTimes(2);
    expect(scheduleDaily).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: 'habit-reminder',
        hour: 7,
        minute: 30,
        title: 'Daily reminder',
      }),
    );

    useSettingsStore.getState().setReminderEnabled(false);
    await flush();
    expect(cancel).toHaveBeenCalledWith('habit-reminder');
  });

  it('enableReminder izin varsa ayarı açar, yoksa kapalı bırakıp false döner', async () => {
    await expect(enableReminder()).resolves.toBe(true);
    expect(useSettingsStore.getState().reminderEnabled).toBe(true);

    useSettingsStore.getState().setReminderEnabled(false);
    jest.mocked(ensureNotificationPermission).mockResolvedValueOnce(false);
    await expect(enableReminder()).resolves.toBe(false);
    expect(useSettingsStore.getState().reminderEnabled).toBe(false);
  });
});
