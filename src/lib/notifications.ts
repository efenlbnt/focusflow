// expo-notifications üzerine ince sarmalayıcı. Yalnızca yerel (cihazda planlanan) bildirimler; uzak push yok.
// Hatalar yutulur ve `console.warn` ile bildirilir: bildirim hatası çağıran özelliği (ör. zamanlayıcı) bozmamalı.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '@/lib/i18n';

const DEFAULT_CHANNEL_ID = 'default';

// Web'de yerel bildirim planlama desteklenmez.
const isSupported = Platform.OS !== 'web';

function warn(action: string, error: unknown): void {
  console.warn(`[notifications] ${action} başarısız`, error);
}

/** Uygulama açılışında bir kez çağrılır: ön plan davranışı + Android varsayılan kanalı. */
export function configureNotifications(): void {
  if (!isSupported) return;
  try {
    // Uygulama ön plandayken de bildirim gösterilir ve ses çalar.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
        name: i18n.t('notifications:channel.default'),
        importance: AndroidImportance.HIGH,
      }).catch((error: unknown) => warn('Kanal oluşturma', error));
    }
  } catch (error) {
    warn('Yapılandırma', error);
  }
}

/** Bildirim izni verilmiş mi; verilmemişse (ve sorulabiliyorsa) ister. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isSupported) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch (error) {
    warn('İzin sorgulama', error);
    return false;
  }
}

export interface ScheduleContent {
  title: string;
  body: string;
  /** Verilirse aynı kimlikle planlanmış önceki bildirimin yerine geçer (çift bildirim oluşmaz). */
  id?: string;
  /** Bildirim sesi; verilmezse çalar. */
  sound?: boolean;
}

/**
 * Verilen ana (epoch ms) yerel bildirim planlar ve bildirim kimliğini döndürür.
 * Zaman geçmişteyse, izin yoksa ya da planlama başarısızsa null döner.
 */
export async function scheduleAt(
  timestampMs: number,
  { title, body, id, sound = true }: ScheduleContent,
): Promise<string | null> {
  if (!isSupported || timestampMs <= Date.now()) return null;
  if (!(await ensureNotificationPermission())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, sound },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: timestampMs,
        channelId: DEFAULT_CHANNEL_ID,
      },
    });
  } catch (error) {
    warn('Planlama', error);
    return null;
  }
}

export interface DailySchedule extends ScheduleContent {
  id: string;
  hour: number;
  minute: number;
}

/**
 * Her gün yerel saatle `hour:minute`'te tekrarlanan bildirim planlar.
 * Aynı `id` ile yeniden çağrı öncekinin yerine geçer. İzin yoksa ya da planlama başarısızsa null döner.
 */
export async function scheduleDaily({
  id,
  hour,
  minute,
  title,
  body,
  sound = true,
}: DailySchedule): Promise<string | null> {
  if (!isSupported) return null;
  if (!(await ensureNotificationPermission())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, sound },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: DEFAULT_CHANNEL_ID,
      },
    });
  } catch (error) {
    warn('Günlük planlama', error);
    return null;
  }
}

/** Planlanmış bildirimi iptal eder; böyle bir bildirim yoksa sessizce geçer. */
export async function cancel(id: string): Promise<void> {
  if (!isSupported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (error) {
    warn('İptal', error);
  }
}
