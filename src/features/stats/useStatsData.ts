// İstatistik verisini yükleyen hook. Türetilmiş değerler `aggregate.ts` saf fonksiyonlarıyla UI'da hesaplanır.
// `db` parametredir (`@/db/client` native modül yüklediği için burada import edilmez).
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { listFocusSessionsInRange, type Database } from '@/db';
import { useHabitsStore } from '@/features/habits';
import { useTagsStore } from '@/features/tags';
import { addDays, fromDateKey, toDateKey } from '@/lib/date';

import type { StatsSession } from './aggregate';

/** 12 ay ısı haritası + bir hafta pay (haftalık grafik geriye gidebilsin diye). */
export const STATS_LOOKBACK_DAYS = 365 + 7;

export type StatsData = {
  loading: boolean;
  /** Yalnızca odak oturumları. */
  sessions: StatsSession[];
  error: Error | null;
  refresh: () => Promise<void>;
};

export function useStatsData(db: Database): StatsData {
  const [sessions, setSessions] = useState<StatsSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const requestId = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    // Yalnızca en son başlatılan istek sonuç yazar; eski yanıt yeniyi ezmez.
    const id = ++requestId.current;
    const isCurrent = () => mounted.current && id === requestId.current;
    try {
      const today = toDateKey(new Date());
      const [rows] = await Promise.all([
        listFocusSessionsInRange(db, {
          from: fromDateKey(addDays(today, -STATS_LOOKBACK_DAYS)).getTime(),
          to: fromDateKey(addDays(today, 1)).getTime(),
        }),
        useTagsStore.getState().load(db),
        useHabitsStore.getState().load(db),
      ]);
      if (!isCurrent()) return;
      setSessions(rows.filter((row) => row.type === 'focus'));
      setError(null);
    } catch (e) {
      if (isCurrent()) setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [db]);

  // Sekme her odaklandığında yeniden oku (yeni oturum / alışkanlık değişikliği yansısın).
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { loading, sessions, error, refresh };
}
