// Faz bitiş anına yerel bildirim planlar; zamanlayıcı running'den çıkınca iptal eder.
// Karar saf fonksiyondadır (`planNotification`); `startTimerNotifications` yalnızca store'u dinleyip uygular.
import { useSettingsStore } from '@/features/settings/settingsStore';
import i18n from '@/lib/i18n';
import { cancel, scheduleAt } from '@/lib/notifications';

import { getEndTimestamp, type TimerPhase, type TimerState } from './timerMachine';
import { useTimerStore } from './timerStore';

// Sabit kimlik: yeniden planlama öncekinin yerine geçer; uygulama yeniden açıldığında da çift bildirim oluşmaz.
const TIMER_NOTIFICATION_ID = 'timer-phase-end';

export type NotificationPlan =
  { action: 'schedule'; at: number; phase: TimerPhase } | { action: 'cancel' } | { action: 'none' };

/**
 * `prev → next` geçişinde bildirime ne yapılacağını söyler.
 * - next running ve bitiş anı değiştiyse `schedule` (start, resume, rehidrasyon). Aynı bitiş anı için `none`;
 *   bu yüzden her saniye çağrılan `tick` yeniden planlamaya yol açmaz.
 * - running'den çıkıldıysa (paused / idle / finished) `cancel`.
 * - prev null ilk senkronizasyondur (uygulama açılışı): running değilse eski oturumdan kalmış olabilecek
 *   bildirim için `cancel`.
 */
export function planNotification(prev: TimerState | null, next: TimerState): NotificationPlan {
  const at = getEndTimestamp(next);
  if (at !== null) {
    if (prev !== null && getEndTimestamp(prev) === at) return { action: 'none' };
    return { action: 'schedule', at, phase: next.phase };
  }
  if (prev === null || prev.status === 'running') return { action: 'cancel' };
  return { action: 'none' };
}

/** Store'u dinleyip bildirimi zamanlayıcıyla eşzamanlı tutar. Dönen fonksiyon dinlemeyi bırakır. */
export function startTimerNotifications(): () => void {
  // İşlemler sıraya dizilir: hızlı başlat → duraklat'ta iptal, süren planlamanın önüne geçemez.
  let queue: Promise<unknown> = Promise.resolve();

  const sync = (prev: TimerState | null, next: TimerState) => {
    const plan = planNotification(prev, next);
    if (plan.action === 'none') return;
    queue = queue.then<unknown>(() =>
      plan.action === 'cancel'
        ? cancel(TIMER_NOTIFICATION_ID)
        : scheduleAt(plan.at, {
            id: TIMER_NOTIFICATION_ID,
            title: i18n.t(`notifications:phaseEnd.${plan.phase}.title`),
            body: i18n.t(`notifications:phaseEnd.${plan.phase}.body`),
            sound: useSettingsStore.getState().soundEnabled,
          }),
    );
  };

  // Rehidrasyon bu çağrıdan önce de sonra da bitmiş olabilir: önce mevcut durum, sonra değişiklikler.
  sync(null, useTimerStore.getState().state);
  return useTimerStore.subscribe((next, prev) => sync(prev.state, next.state));
}
