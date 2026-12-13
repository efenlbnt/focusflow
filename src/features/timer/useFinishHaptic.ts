import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useSettingsStore } from '@/features/settings/settingsStore';

import type { TimerStatus } from './timerMachine';

/** Faz süresi dolduğunda (running → finished) ve uygulama ön plandayken başarı titreşimi verir. */
export function useFinishHaptic(status: TimerStatus): void {
  const previousStatus = useRef(status);

  useEffect(() => {
    const finishedNow = previousStatus.current === 'running' && status === 'finished';
    previousStatus.current = status;
    if (
      finishedNow &&
      AppState.currentState === 'active' &&
      useSettingsStore.getState().hapticsEnabled
    ) {
      // Dokunsal geri bildirim en iyi çabayla verilir; desteklenmeyen cihazda sessizce atlanır.
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, [status]);
}
