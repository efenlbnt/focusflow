import {
  DEFAULT_TIMER_CONFIG,
  createInitialState,
  getElapsedMs,
  getEndTimestamp,
  getRemainingMs,
  nextPhase,
  pause,
  reset,
  resume,
  start,
  tick,
  type TimerConfig,
  type TimerState,
} from '@/features/timer/timerMachine';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Sabit "şimdi": 2026-01-01T09:00:00Z. Testler gerçek saate hiç bakmaz. */
const T0 = Date.UTC(2026, 0, 1, 9, 0, 0);

const config = DEFAULT_TIMER_CONFIG;
const FOCUS_MS = config.focusSec * 1000;

function freeze<T extends object>(value: T): T {
  return Object.freeze(value);
}

/** T0'da başlatılmış, çalışan odak fazı. */
function runningFocus(cfg: TimerConfig = config, now: number = T0): TimerState {
  return start(createInitialState(cfg), now);
}

/** Mevcut fazı baştan sona çalıştırıp bitirir (finished). */
function finishPhase(state: TimerState, now: number): TimerState {
  const running = start(state, now);
  return tick(running, now + running.phaseDurationSec * 1000);
}

/** Mevcut fazı tamamlayıp sonraki faza geçer. */
function completePhase(state: TimerState, cfg: TimerConfig, now: number = T0): TimerState {
  return nextPhase(finishPhase(state, now), cfg);
}

describe('timerMachine', () => {
  describe('DEFAULT_TIMER_CONFIG', () => {
    it('25/5/15 dakika ve 4 odakta bir uzun mola', () => {
      expect(DEFAULT_TIMER_CONFIG).toEqual({
        focusSec: 25 * 60,
        shortBreakSec: 5 * 60,
        longBreakSec: 15 * 60,
        longBreakInterval: 4,
      });
    });
  });

  describe('createInitialState', () => {
    it('idle durumda, odak fazında başlar', () => {
      expect(createInitialState(config)).toEqual({
        status: 'idle',
        phase: 'focus',
        phaseDurationSec: 25 * 60,
        startedAt: null,
        accumulatedMs: 0,
        phaseStartedAt: null,
        completedFocusCount: 0,
        finishedAt: null,
      });
    });

    it('faz süresini verilen config’ten kopyalar', () => {
      const state = createInitialState({ ...config, focusSec: 50 * 60 });
      expect(state.phaseDurationSec).toBe(50 * 60);
    });

    it('idle durumda geçen süre 0, kalan süre tam faz süresidir', () => {
      const state = createInitialState(config);
      expect(getElapsedMs(state, T0)).toBe(0);
      expect(getRemainingMs(state, T0)).toBe(FOCUS_MS);
    });
  });

  describe('start / pause / resume geçişleri', () => {
    it('start: idle → running, zaman damgalarını kaydeder', () => {
      const state = start(createInitialState(config), T0);
      expect(state).toEqual({
        status: 'running',
        phase: 'focus',
        phaseDurationSec: 25 * 60,
        startedAt: T0,
        accumulatedMs: 0,
        phaseStartedAt: T0,
        completedFocusCount: 0,
        finishedAt: null,
      });
    });

    it('pause: running → paused, geçen süreyi biriktirir', () => {
      const state = pause(runningFocus(), T0 + 10 * MIN);
      expect(state.status).toBe('paused');
      expect(state.startedAt).toBeNull();
      expect(state.accumulatedMs).toBe(10 * MIN);
      expect(state.phaseStartedAt).toBe(T0);
    });

    it('resume: paused → running, yeni dilim başlatır ve birikimi korur', () => {
      const paused = pause(runningFocus(), T0 + 10 * MIN);
      const state = resume(paused, T0 + 15 * MIN);
      expect(state.status).toBe('running');
      expect(state.startedAt).toBe(T0 + 15 * MIN);
      expect(state.accumulatedMs).toBe(10 * MIN);
      expect(state.phaseStartedAt).toBe(T0);
    });

    it('start: idle dışındaki durumlarda state’i aynen döner', () => {
      const running = runningFocus();
      const paused = pause(running, T0 + MIN);
      const finished = tick(running, T0 + FOCUS_MS);

      expect(start(running, T0 + 5 * MIN)).toBe(running);
      expect(start(paused, T0 + 5 * MIN)).toBe(paused);
      expect(start(finished, T0 + DAY)).toBe(finished);
    });

    it('pause: running dışındaki durumlarda no-op', () => {
      const idle = createInitialState(config);
      const paused = pause(runningFocus(), T0 + MIN);
      const finished = tick(runningFocus(), T0 + FOCUS_MS);

      expect(pause(idle, T0)).toEqual(idle);
      expect(pause(paused, T0 + 5 * MIN)).toEqual(paused);
      expect(pause(finished, T0 + DAY)).toEqual(finished);
    });

    it('resume: paused dışındaki durumlarda no-op', () => {
      const idle = createInitialState(config);
      const running = runningFocus();
      const finished = tick(running, T0 + FOCUS_MS);

      expect(resume(idle, T0)).toEqual(idle);
      expect(resume(running, T0 + 5 * MIN)).toEqual(running);
      expect(resume(finished, T0 + DAY)).toEqual(finished);
    });
  });

  describe('duraklat / devam', () => {
    it.each([
      ['5 dakika', 5 * MIN],
      ['2 saat', 2 * HOUR],
    ])('10 dk odak, pause, %s bekleme, resume → kalan 15 dk', (_label, waitMs) => {
      const paused = pause(runningFocus(), T0 + 10 * MIN);

      // Duraklatılmışken zaman akmaz.
      expect(getRemainingMs(paused, T0 + 10 * MIN)).toBe(15 * MIN);
      expect(getRemainingMs(paused, T0 + 10 * MIN + waitMs)).toBe(15 * MIN);
      expect(getElapsedMs(paused, T0 + 10 * MIN + waitMs)).toBe(10 * MIN);

      const resumedAt = T0 + 10 * MIN + waitMs;
      const resumed = resume(paused, resumedAt);
      expect(getRemainingMs(resumed, resumedAt)).toBe(15 * MIN);
      expect(getRemainingMs(resumed, resumedAt + 5 * MIN)).toBe(10 * MIN);
      expect(getRemainingMs(resumed, resumedAt + 15 * MIN)).toBe(0);
    });

    it('duraklatılmış fazda tick, bekleme ne kadar uzun olursa olsun bitirmez', () => {
      const paused = pause(runningFocus(), T0 + 10 * MIN);
      expect(tick(paused, T0 + 3 * DAY)).toBe(paused);
    });

    it('birden çok duraklatma: çalışma dilimleri birikir', () => {
      let state = runningFocus(); // T0
      state = pause(state, T0 + 3 * MIN); // 3 dk çalıştı
      state = resume(state, T0 + 10 * MIN);
      state = pause(state, T0 + 14 * MIN); // +4 dk = 7 dk
      state = resume(state, T0 + 60 * MIN);
      state = pause(state, T0 + 65 * MIN); // +5 dk = 12 dk

      expect(state.accumulatedMs).toBe(12 * MIN);
      expect(getElapsedMs(state, T0 + 5 * HOUR)).toBe(12 * MIN);
      expect(getRemainingMs(state, T0 + 5 * HOUR)).toBe(13 * MIN);
      expect(state.phaseStartedAt).toBe(T0);

      const resumedAt = T0 + 6 * HOUR;
      state = resume(state, resumedAt);
      expect(tick(state, resumedAt + 13 * MIN - 1)).toBe(state);

      const finished = tick(state, resumedAt + 13 * MIN);
      expect(finished.status).toBe('finished');
      expect(finished.accumulatedMs).toBe(FOCUS_MS);
    });
  });

  describe('arka plan (zaman damgası tabanlı hesap)', () => {
    it('10 dk hiç tick olmadan geçtikten sonra kalan süre 15 dk', () => {
      const state = runningFocus();
      const now = T0 + 10 * MIN;
      expect(getElapsedMs(state, now)).toBe(10 * MIN);
      expect(getRemainingMs(state, now)).toBe(15 * MIN);
      expect(tick(state, now)).toBe(state);
    });

    it.each([
      ['tam bitiş anında', FOCUS_MS],
      ['40 dk sonra', 40 * MIN],
      ['3 gün sonra', 3 * DAY],
    ])('%s tek tick → finished', (_label, offsetMs) => {
      const running = runningFocus();
      const now = T0 + offsetMs;

      // tick'ten önce de okumalar süreye sıkışıktır.
      expect(getElapsedMs(running, now)).toBe(FOCUS_MS);
      expect(getRemainingMs(running, now)).toBe(0);

      const finished = tick(running, now);
      expect(finished).toEqual({
        status: 'finished',
        phase: 'focus',
        phaseDurationSec: 25 * 60,
        startedAt: null,
        accumulatedMs: FOCUS_MS,
        phaseStartedAt: T0,
        completedFocusCount: 0,
        finishedAt: T0 + FOCUS_MS,
      });
      expect(getElapsedMs(finished, now)).toBe(FOCUS_MS);
      expect(getRemainingMs(finished, now)).toBe(0);
      expect(getRemainingMs(finished, now + DAY)).toBe(0);
    });

    it('mola fazı da süre aşılınca tek tick ile biter', () => {
      const breakRunning = start(completePhase(createInitialState(config), config), T0);
      expect(breakRunning.phase).toBe('shortBreak');

      const finished = tick(breakRunning, T0 + HOUR);
      expect(finished.status).toBe('finished');
      expect(finished.phase).toBe('shortBreak');
      expect(finished.accumulatedMs).toBe(config.shortBreakSec * 1000);
      expect(getRemainingMs(finished, T0 + HOUR)).toBe(0);
    });
  });

  describe('tick', () => {
    it('süre dolmadan aynı referansı döner', () => {
      const state = runningFocus();
      expect(tick(state, T0)).toBe(state);
      expect(tick(state, T0 + 1)).toBe(state);
      expect(tick(state, T0 + FOCUS_MS - 1)).toBe(state);
    });

    it('idle, paused ve finished durumlarında no-op (aynı referans)', () => {
      const idle = createInitialState(config);
      const paused = pause(runningFocus(), T0 + MIN);
      const finished = tick(runningFocus(), T0 + FOCUS_MS);

      expect(tick(idle, T0 + DAY)).toBe(idle);
      expect(tick(paused, T0 + DAY)).toBe(paused);
      expect(tick(finished, T0 + DAY)).toBe(finished);
    });
  });

  describe('getEndTimestamp', () => {
    it('running: başlangıç + faz süresi', () => {
      expect(getEndTimestamp(runningFocus())).toBe(T0 + FOCUS_MS);
    });

    it('pause/resume sonrası duraklama süresi kadar ileri kayar', () => {
      const paused = pause(runningFocus(), T0 + 10 * MIN);
      const resumed = resume(paused, T0 + 17 * MIN);
      // Kalan 15 dk, yeni dilim T0+17dk'da başladı.
      expect(getEndTimestamp(resumed)).toBe(T0 + 32 * MIN);
      expect(getEndTimestamp(resumed)).toBe(T0 + FOCUS_MS + 7 * MIN);
    });

    it('bitiş anı, tick’in fazı bitirdiği anla aynıdır', () => {
      const resumed = resume(pause(runningFocus(), T0 + 10 * MIN), T0 + 17 * MIN);
      const end = getEndTimestamp(resumed);
      if (end === null) throw new Error('running durumda bitiş anı bekleniyordu');

      expect(tick(resumed, end - 1)).toBe(resumed);
      expect(tick(resumed, end).status).toBe('finished');
    });

    it('idle, paused ve finished durumlarında null', () => {
      const idle = createInitialState(config);
      const paused = pause(runningFocus(), T0 + MIN);
      const finished = tick(runningFocus(), T0 + FOCUS_MS);

      expect(getEndTimestamp(idle)).toBeNull();
      expect(getEndTimestamp(paused)).toBeNull();
      expect(getEndTimestamp(finished)).toBeNull();
    });
  });

  describe('nextPhase', () => {
    it('biten odak → kısa mola: idle, sayaç 1, süre config’ten', () => {
      const finished = finishPhase(createInitialState(config), T0);
      expect(nextPhase(finished, config)).toEqual({
        status: 'idle',
        phase: 'shortBreak',
        phaseDurationSec: 5 * 60,
        startedAt: null,
        accumulatedMs: 0,
        phaseStartedAt: null,
        completedFocusCount: 1,
        finishedAt: null,
      });
    });

    it('tam döngü (interval 4): 4. odaktan sonra uzun mola, sonra tekrar odak', () => {
      let state = createInitialState(config);
      const visited: [TimerState['phase'], number][] = [];

      for (let i = 0; i < 9; i++) {
        expect(state.status).toBe('idle');
        visited.push([state.phase, state.completedFocusCount]);
        state = completePhase(state, config, T0 + i * HOUR);
      }

      expect(visited).toEqual([
        ['focus', 0],
        ['shortBreak', 1],
        ['focus', 1],
        ['shortBreak', 2],
        ['focus', 2],
        ['shortBreak', 3],
        ['focus', 3],
        ['longBreak', 4],
        ['focus', 4],
      ]);
    });

    it('uzun mola süresi config’ten gelir ve mola sayacı artırmaz', () => {
      let state = createInitialState(config);
      for (let i = 0; i < 7; i++) state = completePhase(state, config);

      expect(state.phase).toBe('longBreak');
      expect(state.phaseDurationSec).toBe(15 * 60);

      const afterBreak = completePhase(state, config);
      expect(afterBreak.phase).toBe('focus');
      expect(afterBreak.phaseDurationSec).toBe(25 * 60);
      expect(afterBreak.completedFocusCount).toBe(4);
    });

    it('ikinci turda uzun mola 8. odaktan sonra gelir', () => {
      let state = createInitialState(config);
      const breaks: TimerState['phase'][] = [];
      for (let i = 0; i < 16; i++) {
        state = completePhase(state, config);
        if (state.phase !== 'focus') breaks.push(state.phase);
      }

      expect(breaks).toEqual([
        'shortBreak',
        'shortBreak',
        'shortBreak',
        'longBreak',
        'shortBreak',
        'shortBreak',
        'shortBreak',
        'longBreak',
      ]);
      expect(state.completedFocusCount).toBe(8);
    });

    it('özel interval (2): her 2. odaktan sonra uzun mola', () => {
      const custom: TimerConfig = { ...config, longBreakInterval: 2 };
      let state = createInitialState(custom);
      const breaks: TimerState['phase'][] = [];
      for (let i = 0; i < 8; i++) {
        state = completePhase(state, custom);
        if (state.phase !== 'focus') breaks.push(state.phase);
      }

      expect(breaks).toEqual(['shortBreak', 'longBreak', 'shortBreak', 'longBreak']);
    });

    it.each([
      ['idle', (s: TimerState) => s],
      ['running', (s: TimerState) => start(s, T0)],
      ['paused', (s: TimerState) => pause(start(s, T0), T0 + 10 * MIN)],
    ])('atlanan (%s) odak sayacı artırmaz, sonraki faz kısa mola', (_label, prepare) => {
      const skipped = nextPhase(prepare(createInitialState(config)), config);
      expect(skipped).toEqual({
        status: 'idle',
        phase: 'shortBreak',
        phaseDurationSec: 5 * 60,
        startedAt: null,
        accumulatedMs: 0,
        phaseStartedAt: null,
        completedFocusCount: 0,
        finishedAt: null,
      });
    });

    it('uzun mola sırası gelmişken atlanan odak yine kısa molaya geçer', () => {
      let state = createInitialState(config);
      for (let i = 0; i < 6; i++) state = completePhase(state, config);
      expect(state.phase).toBe('focus');
      expect(state.completedFocusCount).toBe(3);

      const skipped = nextPhase(start(state, T0), config);
      expect(skipped.phase).toBe('shortBreak');
      expect(skipped.completedFocusCount).toBe(3);
    });

    it.each([
      ['idle', (s: TimerState) => s],
      ['running', (s: TimerState) => start(s, T0)],
      ['paused', (s: TimerState) => pause(start(s, T0), T0 + MIN)],
    ])('atlanan (%s) mola odak fazına geçer', (_label, prepare) => {
      const shortBreak = completePhase(createInitialState(config), config);
      expect(shortBreak.phase).toBe('shortBreak');

      const focus = nextPhase(prepare(shortBreak), config);
      expect(focus).toEqual({
        status: 'idle',
        phase: 'focus',
        phaseDurationSec: 25 * 60,
        startedAt: null,
        accumulatedMs: 0,
        phaseStartedAt: null,
        completedFocusCount: 1,
        finishedAt: null,
      });
    });

    it('atlanan uzun mola da odak fazına geçer', () => {
      let state = createInitialState(config);
      for (let i = 0; i < 7; i++) state = completePhase(state, config);
      expect(state.phase).toBe('longBreak');

      const focus = nextPhase(state, config);
      expect(focus.phase).toBe('focus');
      expect(focus.status).toBe('idle');
      expect(focus.completedFocusCount).toBe(4);
    });
  });

  describe('reset', () => {
    const idleFocus: TimerState = {
      status: 'idle',
      phase: 'focus',
      phaseDurationSec: 25 * 60,
      startedAt: null,
      accumulatedMs: 0,
      phaseStartedAt: null,
      completedFocusCount: 0,
      finishedAt: null,
    };

    it('çalışan fazı idle yapar', () => {
      expect(reset(runningFocus(), config)).toEqual(idleFocus);
    });

    it('duraklatılmış fazı idle yapar', () => {
      expect(reset(pause(runningFocus(), T0 + 10 * MIN), config)).toEqual(idleFocus);
    });

    it('biten fazı idle yapar ve odağı tamamlanmış saymaz', () => {
      const finished = tick(runningFocus(), T0 + FOCUS_MS);
      expect(reset(finished, config)).toEqual(idleFocus);
    });

    it('fazı ve tamamlanan odak sayacını korur', () => {
      let state = createInitialState(config);
      for (let i = 0; i < 3; i++) state = completePhase(state, config);
      expect(state.phase).toBe('shortBreak');
      expect(state.completedFocusCount).toBe(2);

      const afterReset = reset(pause(start(state, T0), T0 + MIN), config);
      expect(afterReset).toEqual({
        status: 'idle',
        phase: 'shortBreak',
        phaseDurationSec: 5 * 60,
        startedAt: null,
        accumulatedMs: 0,
        phaseStartedAt: null,
        completedFocusCount: 2,
        finishedAt: null,
      });
    });

    it('sıfırlanan faz yeniden baştan çalıştırılabilir', () => {
      const afterReset = reset(pause(runningFocus(), T0 + 10 * MIN), config);
      const restarted = start(afterReset, T0 + HOUR);
      expect(restarted.status).toBe('running');
      expect(restarted.phaseStartedAt).toBe(T0 + HOUR);
      expect(getRemainingMs(restarted, T0 + HOUR)).toBe(FOCUS_MS);
    });

    it('config değiştiyse süreyi yeni config’ten okur', () => {
      const changed: TimerConfig = { ...config, focusSec: 50 * 60 };
      const afterReset = reset(runningFocus(), changed);
      expect(afterReset.phaseDurationSec).toBe(50 * 60);
      expect(getRemainingMs(afterReset, T0)).toBe(50 * MIN);
    });

    it('mola fazında yeni config’in mola süresini okur', () => {
      const shortBreak = completePhase(createInitialState(config), config);
      const afterReset = reset(shortBreak, { ...config, shortBreakSec: 10 * 60 });
      expect(afterReset.phase).toBe('shortBreak');
      expect(afterReset.phaseDurationSec).toBe(10 * 60);
    });
  });

  describe('config değişikliği', () => {
    const changed: TimerConfig = {
      focusSec: 50 * 60,
      shortBreakSec: 10 * 60,
      longBreakSec: 30 * 60,
      longBreakInterval: 2,
    };

    it('çalışan faz config değişikliğinden etkilenmez', () => {
      const running = runningFocus(config);
      // Config "değişti"; state kendi kopyaladığı süreyle devam eder.
      expect(running.phaseDurationSec).toBe(25 * 60);
      expect(getRemainingMs(running, T0 + 10 * MIN)).toBe(15 * MIN);
      expect(getEndTimestamp(running)).toBe(T0 + FOCUS_MS);
      expect(tick(running, T0 + FOCUS_MS).status).toBe('finished');
    });

    it('nextPhase yeni config’in süresini kullanır', () => {
      const finished = tick(runningFocus(config), T0 + FOCUS_MS);
      const next = nextPhase(finished, changed);
      expect(next.phase).toBe('shortBreak');
      expect(next.phaseDurationSec).toBe(10 * 60);
    });

    it('nextPhase yeni config’in longBreakInterval değerini kullanır', () => {
      const afterFirst = completePhase(createInitialState(config), config); // shortBreak, sayaç 1
      const secondFocus = completePhase(afterFirst, config); // focus, sayaç 1
      const next = completePhase(secondFocus, changed); // sayaç 2 → interval 2'nin katı

      expect(next.completedFocusCount).toBe(2);
      expect(next.phase).toBe('longBreak');
      expect(next.phaseDurationSec).toBe(30 * 60);
    });
  });

  describe('saflık', () => {
    it('fonksiyonlar girdi nesnesini değiştirmez', () => {
      const frozenConfig = freeze({ ...config });
      const idle = freeze(createInitialState(frozenConfig));
      const running = freeze(start(idle, T0));
      const paused = freeze(pause(running, T0 + 10 * MIN));
      const resumed = freeze(resume(paused, T0 + 15 * MIN));
      const finished = freeze(tick(resumed, T0 + DAY));
      const states = [idle, running, paused, resumed, finished];
      const snapshots = states.map((s) => ({ ...s }));

      // Dondurulmuş nesneye yazma strict modda TypeError fırlatır.
      for (const state of states) {
        expect(() => {
          start(state, T0 + HOUR);
          pause(state, T0 + HOUR);
          resume(state, T0 + HOUR);
          tick(state, T0 + HOUR);
          tick(state, T0 + 2 * DAY);
          getElapsedMs(state, T0 + HOUR);
          getRemainingMs(state, T0 + HOUR);
          getEndTimestamp(state);
          nextPhase(state, frozenConfig);
          reset(state, frozenConfig);
        }).not.toThrow();
      }

      expect(states).toEqual(snapshots);
      expect(frozenConfig).toEqual(DEFAULT_TIMER_CONFIG);
    });

    it('durum değiştiren geçişler yeni nesne döner', () => {
      const idle = createInitialState(config);
      const running = start(idle, T0);
      const paused = pause(running, T0 + MIN);

      expect(running).not.toBe(idle);
      expect(paused).not.toBe(running);
      expect(resume(paused, T0 + 2 * MIN)).not.toBe(paused);
      expect(tick(running, T0 + FOCUS_MS)).not.toBe(running);
      expect(nextPhase(running, config)).not.toBe(running);
      expect(reset(running, config)).not.toBe(running);
    });

    it('createInitialState her çağrıda bağımsız nesne döner', () => {
      expect(createInitialState(config)).not.toBe(createInitialState(config));
    });

    it('Date.now hiç çağrılmaz', () => {
      const dateNow = jest.spyOn(Date, 'now');
      try {
        const idle = createInitialState(config);
        const running = start(idle, T0);
        const paused = pause(running, T0 + 10 * MIN);
        const resumed = resume(paused, T0 + 15 * MIN);
        const finished = tick(resumed, T0 + DAY);
        tick(resumed, T0 + 16 * MIN);
        for (const state of [idle, running, paused, resumed, finished]) {
          getElapsedMs(state, T0 + HOUR);
          getRemainingMs(state, T0 + HOUR);
          getEndTimestamp(state);
          nextPhase(state, config);
          reset(state, config);
        }

        expect(dateNow).not.toHaveBeenCalled();
      } finally {
        dateNow.mockRestore();
      }
    });
  });

  describe('sınırlar', () => {
    it('now < startedAt (saat geri alındı): elapsed 0’a sıkışır, kalan süreyi aşmaz', () => {
      const running = runningFocus();
      const past = T0 - 2 * HOUR;

      expect(getElapsedMs(running, past)).toBe(0);
      expect(getRemainingMs(running, past)).toBe(FOCUS_MS);
      expect(tick(running, past)).toBe(running);
    });

    it('saat geri alınmışken pause birikimi negatife düşürmez', () => {
      const paused = pause(runningFocus(), T0 - 2 * HOUR);

      expect(paused.status).toBe('paused');
      expect(paused.accumulatedMs).toBeGreaterThanOrEqual(0);
      expect(getElapsedMs(paused, T0)).toBe(0);
      expect(getRemainingMs(paused, T0)).toBe(FOCUS_MS);
    });

    it('birikim varken saat geri alınırsa elapsed negatif olmaz, kalan süreyi aşmaz', () => {
      // Sözleşme yalnızca [0, süre] sıkıştırmasını garanti eder; birikimin korunup
      // korunmayacağı belirtilmediği için burada kesin değer beklenmiyor.
      const resumed = resume(pause(runningFocus(), T0 + 10 * MIN), T0 + 20 * MIN);
      const past = T0 - DAY;

      expect(getElapsedMs(resumed, past)).toBeGreaterThanOrEqual(0);
      expect(getElapsedMs(resumed, past)).toBeLessThanOrEqual(10 * MIN);
      expect(getRemainingMs(resumed, past)).toBeLessThanOrEqual(FOCUS_MS);
      expect(tick(resumed, past)).toBe(resumed);
    });

    it('elapsed + remaining her zaman faz süresine eşittir', () => {
      const running = runningFocus();
      const paused = pause(running, T0 + 7 * MIN);
      const samples = [T0 - DAY, T0, T0 + 1, T0 + 12 * MIN, T0 + FOCUS_MS, T0 + 3 * DAY];

      for (const state of [createInitialState(config), running, paused]) {
        for (const now of samples) {
          const elapsed = getElapsedMs(state, now);
          const remaining = getRemainingMs(state, now);
          expect(elapsed).toBeGreaterThanOrEqual(0);
          expect(elapsed).toBeLessThanOrEqual(FOCUS_MS);
          expect(remaining).toBeGreaterThanOrEqual(0);
          expect(elapsed + remaining).toBe(FOCUS_MS);
        }
      }
    });

    it('süre aşıldıktan sonra tick yerine pause gelse de okumalar süreye sıkışık kalır', () => {
      const paused = pause(runningFocus(), T0 + 40 * MIN);

      expect(getElapsedMs(paused, T0 + 40 * MIN)).toBe(FOCUS_MS);
      expect(getRemainingMs(paused, T0 + 40 * MIN)).toBe(0);
    });
  });
});

describe('finishedAt', () => {
  it('duraklatmalı fazda planlanan bitiş anını yazar, sonraki geçişler temizler', () => {
    const paused = pause(start(createInitialState(config), T0), T0 + 10 * MIN);
    const resumed = resume(paused, T0 + 30 * MIN);
    const finished = tick(resumed, T0 + DAY);

    expect(finished.finishedAt).toBe(T0 + 30 * MIN + (FOCUS_MS - 10 * MIN));
    expect(nextPhase(finished, config).finishedAt).toBeNull();
    expect(reset(finished, config).finishedAt).toBeNull();
  });
});
