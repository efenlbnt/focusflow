/** @jest-environment node */
import Storage from 'expo-sqlite/kv-store';

import {
  createInitialState,
  DEFAULT_TIMER_CONFIG,
  getRemainingMs,
  start,
  useTimerStore,
  type TimerState,
} from '@/features/timer';

const T0 = 1_700_000_000_000;
const MIN = 60_000;
const config = DEFAULT_TIMER_CONFIG;
const FOCUS_MS = config.focusSec * 1000;

const store = () => useTimerStore.getState();
const runningAtT0 = (): TimerState => start(createInitialState(config), T0);

async function rehydrateFrom(state: object, version: number) {
  await Storage.setItem('timer', JSON.stringify({ state: { state, selectedTagId: 3 }, version }));
  await useTimerStore.persist.rehydrate();
}

beforeEach(() => {
  jest.useFakeTimers({ now: T0 });
  useTimerStore.setState({ state: createInitialState(config), selectedTagId: null });
});

afterEach(() => jest.useRealTimers());

describe('timerStore rehidrasyonu', () => {
  it('süre dolduysa finished olur ve planlanan bitiş anını saklar', async () => {
    jest.setSystemTime(T0 + FOCUS_MS + 5 * MIN); // uygulama 5 dk fazla kapalı kaldı
    await rehydrateFrom({ ...runningAtT0(), finishedAt: null }, 1);

    expect(store().state.status).toBe('finished');
    expect(store().state.finishedAt).toBe(T0 + FOCUS_MS);
    expect(store().selectedTagId).toBe(3);
  });

  it('süre dolmadıysa running kalır ve kalan süre doğrudur', async () => {
    jest.setSystemTime(T0 + 5 * MIN); // uygulama 5 dk arka planda kaldı
    await rehydrateFrom({ ...runningAtT0(), finishedAt: null }, 1);

    expect(store().state.status).toBe('running');
    expect(getRemainingMs(store().state, Date.now())).toBe(FOCUS_MS - 5 * MIN);
  });

  it('version 0 kaydı finishedAt=null ile migrate edilir', async () => {
    const { finishedAt: _omit, ...legacy } = { ...runningAtT0(), finishedAt: null };
    jest.setSystemTime(T0 + MIN);
    await rehydrateFrom(legacy, 0);

    expect(store().state).toEqual({ ...legacy, finishedAt: null });
  });
});

describe('timerStore eylemleri', () => {
  beforeEach(() => {
    store().start();
    jest.setSystemTime(T0 + FOCUS_MS + MIN); // tick görmeden süre doldu
  });

  it('pause süresi dolmuş fazı duraklatmaz, finished yapar', () => {
    store().pause();

    expect(store().state.status).toBe('finished');
    expect(store().state.finishedAt).toBe(T0 + FOCUS_MS);
  });

  it('skip önce tick yapar: biten odak sayılır ve uzun/kısa mola gelir', () => {
    store().skip();

    expect(store().state.phase).toBe('shortBreak');
    expect(store().state.completedFocusCount).toBe(1);
  });

  it('reset önce tick yapar, sonra fazı idle olarak sıfırlar', () => {
    store().reset();

    expect(store().state.status).toBe('idle');
    expect(store().state.phase).toBe('focus');
    expect(store().state.finishedAt).toBeNull();
  });
});

describe('timerStore.setConfig', () => {
  const longer = { ...config, focusSec: 30 * 60, shortBreakSec: 10 * 60 };

  afterEach(() => useTimerStore.setState({ config }));

  it('idle iken yeni süre mevcut faza hemen uygulanır', () => {
    store().setConfig(longer);

    expect(store().state.status).toBe('idle');
    expect(store().state.phaseDurationSec).toBe(30 * 60);
  });

  it('running iken mevcut faz değişmez, süre bir sonraki fazda uygulanır', () => {
    store().start();
    store().setConfig(longer);

    expect(store().state.phaseDurationSec).toBe(config.focusSec);

    store().skip();
    expect(store().state.phase).toBe('shortBreak');
    expect(store().state.phaseDurationSec).toBe(10 * 60);
  });
});
