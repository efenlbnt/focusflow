import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import * as machine from './timerMachine';
import { DEFAULT_TIMER_CONFIG, type TimerConfig, type TimerState } from './timerMachine';

export interface TimerStore {
  state: TimerState;
  config: TimerConfig;
  selectedTagId: number | null;
  start: () => void;
  pause: () => void;
  resume: () => void;
  /** Süre dolduysa durumu finished'a geçirir; UI'ın periyodik çağırması ve rehidrasyon için. */
  tick: () => void;
  /** Sonraki faza geçer (atla ya da biten fazdan devam). */
  skip: () => void;
  reset: () => void;
  selectTag: (id: number | null) => void;
  setConfig: (config: TimerConfig) => void;
}

export const useTimerStore = create<TimerStore>()(
  persist(
    (set, get) => {
      // Saf geçiş aynı referansı döndürdüyse set çağrılmaz (gereksiz render ve diske yazma olmaz).
      const apply = (transition: (state: TimerState, config: TimerConfig) => TimerState) => {
        const { state, config } = get();
        const next = transition(state, config);
        if (next !== state) set({ state: next });
      };

      // Süresi dolmuş ama tick görmemiş faz önce ayrı bir geçişle finished olur;
      // böylece kaydedici bitişi tek ve tutarlı bir `now` ile görür.
      const settle = () => apply((state) => machine.tick(state, Date.now()));

      return {
        state: machine.createInitialState(DEFAULT_TIMER_CONFIG),
        config: DEFAULT_TIMER_CONFIG,
        selectedTagId: null,
        start: () => apply((state) => machine.start(state, Date.now())),
        pause: () => {
          settle();
          apply((state) => machine.pause(state, Date.now()));
        },
        resume: () => apply((state) => machine.resume(state, Date.now())),
        tick: () => apply((state) => machine.tick(state, Date.now())),
        skip: () => {
          settle();
          apply(machine.nextPhase);
        },
        reset: () => {
          settle();
          apply(machine.reset);
        },
        selectTag: (id) => set({ selectedTagId: id }),
        // Ayarlar store'u besler. Idle faz hemen yeni süreyi alır; running/paused/finished faz değişmez,
        // yeni süre bir sonraki fazda uygulanır.
        setConfig: (config) => {
          const prev = get().config;
          if (
            prev.focusSec === config.focusSec &&
            prev.shortBreakSec === config.shortBreakSec &&
            prev.longBreakSec === config.longBreakSec &&
            prev.longBreakInterval === config.longBreakInterval
          ) {
            return;
          }
          set({ config });
          if (get().state.status === 'idle') apply(machine.reset);
        },
      };
    },
    {
      name: 'timer',
      storage: createJSONStorage(() => Storage),
      // Config kalıcı değil: ayarlar store'undan gelir.
      partialize: ({ state, selectedTagId }) => ({ state, selectedTagId }),
      // Uygulama kapalıyken süre dolduysa açılışta finished'a geç.
      version: 1,
      // v0 kayıtlarında `finishedAt` yok.
      migrate: (persisted) => {
        const saved = persisted as {
          state: Omit<TimerState, 'finishedAt'> & { finishedAt?: number | null };
        };
        return { ...saved, state: { ...saved.state, finishedAt: saved.state.finishedAt ?? null } };
      },
      onRehydrateStorage: () => (store) => store?.tick(),
    },
  ),
);
