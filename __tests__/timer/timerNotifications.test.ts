import {
  DEFAULT_TIMER_CONFIG,
  createInitialState,
  nextPhase,
  pause,
  reset,
  resume,
  start,
  tick,
} from '@/features/timer/timerMachine';
import { planNotification, startTimerNotifications } from '@/features/timer/timerNotifications';
import { useTimerStore } from '@/features/timer/timerStore';
import i18n from '@/lib/i18n';
import { cancel, scheduleAt } from '@/lib/notifications';

jest.mock('@/lib/notifications', () => ({
  scheduleAt: jest.fn(async () => 'timer-phase-end'),
  cancel: jest.fn(async () => undefined),
}));

const MIN = 60_000;
/** Sabit "şimdi": 2026-01-01T09:00:00Z. */
const T0 = Date.UTC(2026, 0, 1, 9, 0, 0);

const config = DEFAULT_TIMER_CONFIG;
const FOCUS_MS = config.focusSec * 1000;

const idle = createInitialState(config);
const running = start(idle, T0);

describe('planNotification', () => {
  it('start: faz bitiş anına planlar', () => {
    expect(planNotification(idle, running)).toEqual({
      action: 'schedule',
      at: T0 + FOCUS_MS,
      phase: 'focus',
    });
  });

  it('tick (süre dolmadan): durum aynı kaldığı için yeniden planlamaz', () => {
    expect(planNotification(running, tick(running, T0 + MIN))).toEqual({ action: 'none' });
  });

  it('bitiş anı aynı kalan farklı referanslı running durumunda yeniden planlamaz', () => {
    expect(planNotification(running, { ...running })).toEqual({ action: 'none' });
  });

  it('pause: iptal eder', () => {
    expect(planNotification(running, pause(running, T0 + MIN))).toEqual({ action: 'cancel' });
  });

  it('resume: duraklatılan süre kadar ötelenmiş yeni bitiş anına planlar', () => {
    const paused = pause(running, T0 + MIN);
    // 1 dk çalıştı, 5 dk duraklatıldı → bitiş 5 dk ötelenir.
    expect(planNotification(paused, resume(paused, T0 + 6 * MIN))).toEqual({
      action: 'schedule',
      at: T0 + FOCUS_MS + 5 * MIN,
      phase: 'focus',
    });
  });

  it('finished: iptal eder', () => {
    expect(planNotification(running, tick(running, T0 + FOCUS_MS))).toEqual({ action: 'cancel' });
  });

  it('skip ve reset (running iken): iptal eder', () => {
    expect(planNotification(running, nextPhase(running, config))).toEqual({ action: 'cancel' });
    expect(planNotification(running, reset(running, config))).toEqual({ action: 'cancel' });
  });

  it('running olmayan durumlar arası geçişte bir şey yapmaz', () => {
    const paused = pause(running, T0 + MIN);
    const finished = tick(running, T0 + FOCUS_MS);
    expect(planNotification(paused, reset(paused, config))).toEqual({ action: 'none' });
    expect(planNotification(finished, nextPhase(finished, config))).toEqual({ action: 'none' });
  });

  it('mola fazında bildirim mola fazıyla planlanır', () => {
    const breakIdle = nextPhase(tick(running, T0 + FOCUS_MS), config);
    expect(planNotification(breakIdle, start(breakIdle, T0 + FOCUS_MS))).toEqual({
      action: 'schedule',
      at: T0 + FOCUS_MS + config.shortBreakSec * 1000,
      phase: 'shortBreak',
    });
  });

  it('ilk senkronizasyon (prev null): running ise planlar, değilse eski bildirimi iptal eder', () => {
    expect(planNotification(null, running)).toEqual({
      action: 'schedule',
      at: T0 + FOCUS_MS,
      phase: 'focus',
    });
    expect(planNotification(null, idle)).toEqual({ action: 'cancel' });
  });
});

describe('startTimerNotifications', () => {
  const scheduleAtMock = jest.mocked(scheduleAt);
  const cancelMock = jest.mocked(cancel);
  let nowSpy: jest.SpiedFunction<typeof Date.now>;
  let stop: (() => void) | undefined;

  /** Bildirim kuyruğundaki (promise zinciri) bekleyen işleri tamamlar. */
  const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

  beforeEach(async () => {
    nowSpy = jest.spyOn(Date, 'now').mockReturnValue(T0);
    await flush();
    useTimerStore.setState({ state: createInitialState(config) });
    jest.clearAllMocks();
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    nowSpy.mockRestore();
  });

  it('başlangıçta idle ise eski oturumdan kalan bildirimi iptal eder', async () => {
    stop = startTimerNotifications();
    await flush();

    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(scheduleAtMock).not.toHaveBeenCalled();
  });

  it('start: bitiş anına bir kez planlar; ardışık tick yeniden planlamaz', async () => {
    stop = startTimerNotifications();
    useTimerStore.getState().start();
    await flush();

    expect(scheduleAtMock).toHaveBeenCalledTimes(1);
    expect(scheduleAtMock).toHaveBeenCalledWith(T0 + FOCUS_MS, {
      id: 'timer-phase-end',
      title: i18n.t('notifications:phaseEnd.focus.title'),
      body: i18n.t('notifications:phaseEnd.focus.body'),
      sound: true,
    });

    for (const elapsed of [1000, 2000, 3000]) {
      nowSpy.mockReturnValue(T0 + elapsed);
      useTimerStore.getState().tick();
    }
    // Durumla ilgisiz store değişiklikleri de yeniden planlamamalı.
    useTimerStore.getState().selectTag(null);
    await flush();

    expect(scheduleAtMock).toHaveBeenCalledTimes(1);
  });

  it('pause iptal eder; resume yeni bitiş anıyla yeniden planlar', async () => {
    stop = startTimerNotifications();
    useTimerStore.getState().start();
    await flush();
    cancelMock.mockClear();

    nowSpy.mockReturnValue(T0 + MIN);
    useTimerStore.getState().pause();
    await flush();
    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(cancelMock).toHaveBeenCalledWith('timer-phase-end');

    nowSpy.mockReturnValue(T0 + 6 * MIN);
    useTimerStore.getState().resume();
    await flush();
    expect(scheduleAtMock).toHaveBeenCalledTimes(2);
    expect(scheduleAtMock).toHaveBeenLastCalledWith(
      T0 + FOCUS_MS + 5 * MIN,
      expect.objectContaining({ id: 'timer-phase-end' }),
    );
  });

  it('skip ve reset iptal eder', async () => {
    stop = startTimerNotifications();
    await flush();
    cancelMock.mockClear();

    useTimerStore.getState().start();
    useTimerStore.getState().reset();
    await flush();
    expect(cancelMock).toHaveBeenCalledTimes(1);

    useTimerStore.getState().start();
    useTimerStore.getState().skip();
    await flush();
    expect(cancelMock).toHaveBeenCalledTimes(2);
  });

  it('hızlı start → pause: iptal, süren planlamadan sonra çalışır', async () => {
    stop = startTimerNotifications();
    await flush();
    jest.clearAllMocks();

    let resolveSchedule: (id: string) => void = () => undefined;
    scheduleAtMock.mockImplementationOnce(
      () => new Promise<string>((resolve) => (resolveSchedule = resolve)),
    );

    useTimerStore.getState().start();
    useTimerStore.getState().pause();
    await flush();
    // Planlama (ör. izin penceresi) henüz bitmedi: iptal beklemeli.
    expect(scheduleAtMock).toHaveBeenCalledTimes(1);
    expect(cancelMock).not.toHaveBeenCalled();

    resolveSchedule('timer-phase-end');
    await flush();
    expect(cancelMock).toHaveBeenCalledTimes(1);
  });

  it('başlangıçta running ise (rehidrasyon sonrası) bildirimi yeniden planlar', async () => {
    useTimerStore.setState({ state: start(createInitialState(config), T0 - MIN) });

    stop = startTimerNotifications();
    await flush();

    expect(scheduleAtMock).toHaveBeenCalledTimes(1);
    expect(scheduleAtMock).toHaveBeenCalledWith(
      T0 - MIN + FOCUS_MS,
      expect.objectContaining({ id: 'timer-phase-end' }),
    );
    expect(cancelMock).not.toHaveBeenCalled();
  });

  it('unsubscribe sonrası çağrı yapmaz', async () => {
    stop = startTimerNotifications();
    await flush();
    jest.clearAllMocks();

    stop();
    useTimerStore.getState().start();
    useTimerStore.getState().pause();
    await flush();

    expect(scheduleAtMock).not.toHaveBeenCalled();
    expect(cancelMock).not.toHaveBeenCalled();
  });
});
