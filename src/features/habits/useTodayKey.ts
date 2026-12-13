import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toDateKey } from '@/lib/date';

// Zamanlayıcı gece yarısından hemen sonraya kurulur; erken tetiklenmeye karşı küçük pay bırakılır.
const MIDNIGHT_MARGIN_MS = 1000;

/**
 * Bugünün tarih anahtarı (`YYYY-MM-DD`, yerel saat). Uygulama açıkken gece yarısı geçince ve uygulama
 * ön plana dönünce yeniden hesaplanır; böylece liste yeni güne kendiliğinden geçer.
 */
export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const refresh = () => setTodayKey(toDateKey(new Date()));
    const schedule = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(
        () => {
          refresh();
          schedule();
        },
        nextMidnight.getTime() - now.getTime() + MIDNIGHT_MARGIN_MS,
      );
    };

    schedule();
    // Arka plandayken zamanlayıcı duraklayabilir; ön plana dönünce günü yeniden oku.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refresh();
      clearTimeout(timer);
      schedule();
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return todayKey;
}
