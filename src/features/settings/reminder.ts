// Günlük alışkanlık hatırlatıcısı: ayarlardaki değişiklikleri tekrarlayan yerel bildirime yansıtır.
// Karar saf fonksiyondadır (`planReminder`); `startHabitReminder` yalnızca store'u dinleyip uygular.
import i18n, { resolveLanguage } from '@/lib/i18n';
import { cancel, ensureNotificationPermission, scheduleDaily } from '@/lib/notifications';

import { useSettingsStore, type SettingsValues } from './settingsStore';

// Sabit kimlik: yeniden planlama öncekinin yerine geçer.
export const REMINDER_NOTIFICATION_ID = 'habit-reminder';

export type ReminderSettings = Pick<
  SettingsValues,
  'reminderEnabled' | 'reminderTime' | 'language' | 'soundEnabled'
>;

export type ReminderPlan =
  | { action: 'schedule'; hour: number; minute: number; sound: boolean }
  | { action: 'cancel' }
  | { action: 'none' };

/**
 * `prev → next` ayar geçişinde bildirime ne yapılacağını söyler. prev null ilk senkronizasyondur:
 * kapalıysa eski oturumdan kalmış bildirim için `cancel`.
 * - Açık ve saat/dil/ses değiştiyse (ya da yeni açıldıysa) `schedule`; kapanınca `cancel`; aksi halde `none`.
 */
export function planReminder(prev: ReminderSettings | null, next: ReminderSettings): ReminderPlan {
  if (!next.reminderEnabled) {
    return prev === null || prev.reminderEnabled ? { action: 'cancel' } : { action: 'none' };
  }
  const { hour, minute } = next.reminderTime;
  if (
    prev !== null &&
    prev.reminderEnabled &&
    prev.reminderTime.hour === hour &&
    prev.reminderTime.minute === minute &&
    prev.language === next.language &&
    prev.soundEnabled === next.soundEnabled
  ) {
    return { action: 'none' };
  }
  return { action: 'schedule', hour, minute, sound: next.soundEnabled };
}

/**
 * Hatırlatıcıyı açmak için kullanılır: önce bildirim izni ister; verilmezse ayar kapalı kalır ve false döner
 * (UI "izin gerekli" göstermeli). İzin varsa ayarı açar ve true döner.
 */
export async function enableReminder(): Promise<boolean> {
  const granted = await ensureNotificationPermission();
  useSettingsStore.getState().setReminderEnabled(granted);
  return granted;
}

/** Ayar store'unu dinleyip hatırlatıcıyı ayarlarla eşzamanlı tutar. Dönen fonksiyon dinlemeyi bırakır. */
export function startHabitReminder(): () => void {
  // İşlemler sıraya dizilir: hızlı aç → kapat'ta iptal, süren planlamanın önüne geçemez.
  let queue: Promise<unknown> = Promise.resolve();

  const sync = (prev: ReminderSettings | null, next: ReminderSettings) => {
    const plan = planReminder(prev, next);
    if (plan.action === 'none') return;
    queue = queue.then<unknown>(() => {
      if (plan.action === 'cancel') return cancel(REMINDER_NOTIFICATION_ID);
      // Dil değişimi i18n'e sonradan yansıyabilir; metin tercihten çözülen dille üretilir.
      const lng = resolveLanguage(next.language);
      return scheduleDaily({
        id: REMINDER_NOTIFICATION_ID,
        hour: plan.hour,
        minute: plan.minute,
        title: i18n.t('notifications:reminder.title', { lng }),
        body: i18n.t('notifications:reminder.body', { lng }),
        sound: plan.sound,
      });
    });
  };

  // Rehidrasyon bu çağrıdan önce de sonra da bitebilir: sonrası store değişimi olarak abonelikten gelir.
  sync(null, useSettingsStore.getState());
  return useSettingsStore.subscribe((next, prev) => sync(prev, next));
}
