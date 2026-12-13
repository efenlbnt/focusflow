// "Otomatik sonraki faz" ayarı açıkken biten fazın ardından sonraki faz kendiliğinden başlar.
import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';

import { useSettingsStore } from '@/features/settings/settingsStore';

import { useTimerStore } from './timerStore';

/**
 * Zamanlayıcıyı dinler; faz doğal olarak `running → finished` olunca ve ayar açıksa `skip()` + `start()` yapar.
 * Kaydedici ve bildirim abonelikleri bundan ÖNCE başlatılmalı: zustand dinleyicileri kayıt sırasıyla çağırır,
 * böylece bitiş kaydı ve bildirim eski durumu görür, sonra bu abonelik fazı ilerletir.
 * Rehidrasyonla gelen (uygulama kapalıyken biten) fazlar ilerletilmez.
 * Faz React'te `finished` olarak görünmediği için `useFinishHaptic` çalışmaz; titreşim burada verilir.
 */
export function startAutoAdvance(): () => void {
  return useTimerStore.subscribe((current, previous) => {
    if (!useTimerStore.persist.hasHydrated()) return;
    if (previous.state.status !== 'running' || current.state.status !== 'finished') return;
    const { autoStartNext, hapticsEnabled } = useSettingsStore.getState();
    if (!autoStartNext) return;
    current.skip();
    current.start();
    if (hapticsEnabled && AppState.currentState === 'active') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  });
}
