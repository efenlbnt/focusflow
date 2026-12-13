// Saf zamanlayıcı durum makinesi.
// Sayaç tutulmaz: başlangıç zaman damgası saklanır, kalan süre her seferinde `now` ile hesaplanır.
// Bu yüzden uygulama arka planda kalsa ya da kapansa bile süre doğru kalır.
// Fonksiyonlar `Date.now()` çağırmaz (now parametredir) ve girdiyi mutasyona uğratmaz.

export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerConfig {
  focusSec: number;
  shortBreakSec: number;
  longBreakSec: number;
  /** Kaç odak fazında bir uzun mola verileceği. */
  longBreakInterval: number;
}

export const DEFAULT_TIMER_CONFIG: TimerConfig = {
  focusSec: 25 * 60,
  shortBreakSec: 5 * 60,
  longBreakSec: 15 * 60,
  longBreakInterval: 4,
};

export interface TimerState {
  status: TimerStatus;
  phase: TimerPhase;
  /** Faz başlarken config'ten kopyalanır; süre değişikliği sonraki fazda uygulanır. */
  phaseDurationSec: number;
  /** Mevcut çalışma diliminin başlangıcı (epoch ms); running değilken null. */
  startedAt: number | null;
  /** Önceki dilimlerde (duraklatmalardan önce) geçen süre. */
  accumulatedMs: number;
  /** Fazın ilk başlatıldığı an (epoch ms); idle'da null. */
  phaseStartedAt: number | null;
  /** Tamamlanan odak fazı sayısı. */
  completedFocusCount: number;
  /** Fazın doğal bitiş anı (epoch ms, planlanan bitiş); yalnızca finished iken dolu. */
  finishedAt: number | null;
}

function phaseDurationSec(phase: TimerPhase, config: TimerConfig): number {
  switch (phase) {
    case 'focus':
      return config.focusSec;
    case 'shortBreak':
      return config.shortBreakSec;
    case 'longBreak':
      return config.longBreakSec;
  }
}

function idlePhase(
  phase: TimerPhase,
  config: TimerConfig,
  completedFocusCount: number,
): TimerState {
  return {
    status: 'idle',
    phase,
    phaseDurationSec: phaseDurationSec(phase, config),
    startedAt: null,
    accumulatedMs: 0,
    phaseStartedAt: null,
    completedFocusCount,
    finishedAt: null,
  };
}

export function createInitialState(config: TimerConfig): TimerState {
  return idlePhase('focus', config, 0);
}

/** idle → running. Diğer durumlarda state aynen döner. */
export function start(state: TimerState, now: number): TimerState {
  if (state.status !== 'idle') return state;
  return {
    ...state,
    status: 'running',
    startedAt: now,
    accumulatedMs: 0,
    phaseStartedAt: now,
    finishedAt: null,
  };
}

/** running → paused. Geçen süre accumulatedMs'e eklenir. */
export function pause(state: TimerState, now: number): TimerState {
  if (state.status !== 'running') return state;
  return { ...state, status: 'paused', startedAt: null, accumulatedMs: getElapsedMs(state, now) };
}

/** paused → running. */
export function resume(state: TimerState, now: number): TimerState {
  if (state.status !== 'paused') return state;
  return { ...state, status: 'running', startedAt: now };
}

/** Fazda geçen süre; [0, phaseDurationSec * 1000] aralığına sıkıştırılır. */
export function getElapsedMs(state: TimerState, now: number): number {
  // Cihaz saati geri alınırsa mevcut dilim negatif olabilir; birikmiş süre bundan etkilenmemeli.
  const currentSliceMs = state.startedAt === null ? 0 : Math.max(0, now - state.startedAt);
  const totalMs = state.phaseDurationSec * 1000;
  return Math.min(totalMs, Math.max(0, state.accumulatedMs + currentSliceMs));
}

export function getRemainingMs(state: TimerState, now: number): number {
  return state.phaseDurationSec * 1000 - getElapsedMs(state, now);
}

/** Running iken fazın biteceği an (epoch ms); değilse null. */
export function getEndTimestamp(state: TimerState): number | null {
  if (state.status !== 'running' || state.startedAt === null) return null;
  return state.startedAt + state.phaseDurationSec * 1000 - state.accumulatedMs;
}

/** Running ve süre dolduysa finished'a geçirir; değilse aynı referansı döndürür. */
export function tick(state: TimerState, now: number): TimerState {
  if (state.status !== 'running' || getRemainingMs(state, now) > 0) return state;
  return {
    ...state,
    status: 'finished',
    startedAt: null,
    accumulatedMs: state.phaseDurationSec * 1000,
    // Süre dolmuş olduğundan planlanan bitiş anı `now`'dan büyük olamaz.
    finishedAt: getEndTimestamp(state) ?? now,
  };
}

/**
 * Sonraki faza idle olarak geçer. Doğal bitişten (finished) ya da atlamak için diğer durumlardan çağrılabilir.
 * Yalnızca tamamlanan (finished) odak sayacı artırır; atlanan odak sayılmaz ve ardından kısa mola gelir.
 */
export function nextPhase(state: TimerState, config: TimerConfig): TimerState {
  if (state.phase !== 'focus') return idlePhase('focus', config, state.completedFocusCount);
  if (state.status !== 'finished')
    return idlePhase('shortBreak', config, state.completedFocusCount);

  const completedFocusCount = state.completedFocusCount + 1;
  const isLongBreak = completedFocusCount % config.longBreakInterval === 0;
  return idlePhase(isLongBreak ? 'longBreak' : 'shortBreak', config, completedFocusCount);
}

/** Mevcut fazı idle'a döndürür; süre config'ten yeniden okunur, completedFocusCount korunur. */
export function reset(state: TimerState, config: TimerConfig): TimerState {
  return idlePhase(state.phase, config, state.completedFocusCount);
}
