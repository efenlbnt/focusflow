import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(async () => 'scheduled-id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
}));

type NotificationsApi = typeof import('@/lib/notifications');

const mocked = jest.mocked(Notifications);
const NOW = Date.UTC(2026, 0, 1, 9, 0, 0);
const content = { title: 'Başlık', body: 'Metin' };

/**
 * Android dalı modül yüklenirken `Platform.OS`'ten okunduğu için platformu ayarlayıp modülü taze yükler.
 * (`Platform.OS !== 'web'` Babel tarafından derlenirken sabitlendiğinden web yolu burada test edilemez.)
 */
function loadFor(os: typeof Platform.OS): NotificationsApi {
  Platform.OS = os;
  let api!: NotificationsApi;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    api = require('@/lib/notifications') as NotificationsApi;
  });
  return api;
}

function setPermission(granted: boolean, canAskAgain = true): void {
  mocked.getPermissionsAsync.mockResolvedValue({ granted, canAskAgain } as never);
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(NOW);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  Platform.OS = 'ios';
});

describe('ensureNotificationPermission', () => {
  it('izin zaten verilmişse sormadan true döner', async () => {
    setPermission(true);

    await expect(loadFor('ios').ensureNotificationPermission()).resolves.toBe(true);
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('izin yoksa ister ve sonucu döndürür', async () => {
    setPermission(false);
    mocked.requestPermissionsAsync.mockResolvedValue({ granted: true } as never);

    await expect(loadFor('ios').ensureNotificationPermission()).resolves.toBe(true);
    expect(mocked.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('kullanıcı reddettiyse ve tekrar sorulamıyorsa istemeden false döner', async () => {
    setPermission(false, false);

    await expect(loadFor('ios').ensureNotificationPermission()).resolves.toBe(false);
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('istek reddedilirse false döner', async () => {
    setPermission(false);
    mocked.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);

    await expect(loadFor('ios').ensureNotificationPermission()).resolves.toBe(false);
  });

  it('native hata fırlatırsa false döner ve uyarır', async () => {
    mocked.getPermissionsAsync.mockRejectedValue(new Error('boom'));

    await expect(loadFor('ios').ensureNotificationPermission()).resolves.toBe(false);
    expect(console.warn).toHaveBeenCalled();
  });
});

describe('scheduleAt', () => {
  it('geçmiş zamanı planlamaz', async () => {
    setPermission(true);

    await expect(loadFor('ios').scheduleAt(NOW - 1, content)).resolves.toBeNull();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('izin yoksa planlamaz', async () => {
    setPermission(false, false);

    await expect(loadFor('ios').scheduleAt(NOW + 1000, content)).resolves.toBeNull();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('izin varken DATE tetikleyicisiyle planlar ve kimliği döndürür', async () => {
    setPermission(true);

    await expect(
      loadFor('ios').scheduleAt(NOW + 1000, { ...content, id: 'timer', sound: false }),
    ).resolves.toBe('scheduled-id');
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: 'timer',
      content: { title: 'Başlık', body: 'Metin', sound: false },
      trigger: { type: 'date', date: NOW + 1000, channelId: 'default' },
    });
  });

  it('planlama hata verirse null döner ve uyarır', async () => {
    setPermission(true);
    mocked.scheduleNotificationAsync.mockRejectedValueOnce(new Error('boom'));

    await expect(loadFor('ios').scheduleAt(NOW + 1000, content)).resolves.toBeNull();
    expect(console.warn).toHaveBeenCalled();
  });
});

describe('scheduleDaily', () => {
  const daily = { ...content, id: 'habit-reminder', hour: 20, minute: 30 };

  it('izin varken DAILY tetikleyicisiyle planlar', async () => {
    setPermission(true);

    await expect(loadFor('ios').scheduleDaily(daily)).resolves.toBe('scheduled-id');
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: 'habit-reminder',
      content: { title: 'Başlık', body: 'Metin', sound: true },
      trigger: { type: 'daily', hour: 20, minute: 30, channelId: 'default' },
    });
  });

  it('izin yoksa null döner', async () => {
    setPermission(false, false);

    await expect(loadFor('ios').scheduleDaily(daily)).resolves.toBeNull();
  });

  it('planlama hata verirse null döner', async () => {
    setPermission(true);
    mocked.scheduleNotificationAsync.mockRejectedValueOnce(new Error('boom'));

    await expect(loadFor('ios').scheduleDaily(daily)).resolves.toBeNull();
    expect(console.warn).toHaveBeenCalled();
  });
});

describe('cancel', () => {
  it('bildirimi iptal eder', async () => {
    await loadFor('ios').cancel('timer');

    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('timer');
  });

  it('hata fırlatmaz, uyarır', async () => {
    mocked.cancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('yok'));

    await expect(loadFor('ios').cancel('timer')).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalled();
  });
});

describe('configureNotifications', () => {
  it('ön plan işleyicisini kurar; Android’de kanal da oluşturur', () => {
    loadFor('android').configureNotifications();

    expect(mocked.setNotificationHandler).toHaveBeenCalledTimes(1);
    expect(mocked.setNotificationChannelAsync).toHaveBeenCalledWith(
      'default',
      expect.objectContaining({ importance: 4 }),
    );
  });

  it('iOS’ta kanal oluşturmaz', () => {
    loadFor('ios').configureNotifications();

    expect(mocked.setNotificationHandler).toHaveBeenCalledTimes(1);
    expect(mocked.setNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it('kanal hatası yutulur ve uyarılır', async () => {
    mocked.setNotificationChannelAsync.mockRejectedValueOnce(new Error('boom'));

    loadFor('android').configureNotifications();
    await jest.advanceTimersByTimeAsync(0);

    expect(console.warn).toHaveBeenCalled();
  });

  it('işleyici kurulumu fırlatırsa uygulama çökmez', () => {
    mocked.setNotificationHandler.mockImplementationOnce(() => {
      throw new Error('boom');
    });

    expect(() => loadFor('ios').configureNotifications()).not.toThrow();
    expect(console.warn).toHaveBeenCalled();
  });
});
