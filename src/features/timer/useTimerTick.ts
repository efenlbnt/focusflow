import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useTimerStore } from './timerStore';

const REFRESH_INTERVAL_MS = 250;

/**
 * Zamanlayıcı ekranını tazeler ve güncel `now` değerini (epoch ms) döndürür.
 * Buradaki interval süre SAYMAZ: kalan süre her çizimde `getRemainingMs(state, now)` ile zaman
 * damgasından hesaplanır. Interval yalnızca yeniden çizimi ve süre dolunca finished geçişini tetikler;
 * running değilken çalışmaz. Uygulama ön plana dönünce beklemeden tazelenir.
 */
export function useTimerTick(): number {
  const isRunning = useTimerStore((store) => store.state.status === 'running');
  const tick = useTimerStore((store) => store.tick);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => {
      tick();
      setNow(Date.now());
    };

    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') refresh();
    });
    const interval = isRunning ? setInterval(refresh, REFRESH_INTERVAL_MS) : null;

    return () => {
      subscription.remove();
      if (interval !== null) clearInterval(interval);
    };
  }, [isRunning, tick]);

  return now;
}
