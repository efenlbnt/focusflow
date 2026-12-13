/** @jest-environment node */
import * as Haptics from 'expo-haptics';
import { AppState, type AppStateStatus } from 'react-native';

import { listFocusSessionsInRange, type Database } from '@/db';
import { createTestDb } from '@/db/testing';
import { useSettingsStore } from '@/features/settings/settingsStore';
import {
  createInitialState,
  DEFAULT_TIMER_CONFIG,
  startSessionRecorder,
  useTimerStore,
} from '@/features/timer';
import { startAutoAdvance } from '@/features/timer/autoAdvance';

const T0 = 1_700_000_000_000;
const config = DEFAULT_TIMER_CONFIG;
const FOCUS_MS = config.focusSec * 1000;

describe('startAutoAdvance', () => {
  let db: Database;
  let now: number;
  let stops: (() => void)[] = [];

  const store = () => useTimerStore.getState();
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  const allSessions = () => listFocusSessionsInRange(db, { from: 0, to: Number.MAX_SAFE_INTEGER });

  beforeEach(async () => {
    await flush(); // store rehidrasyonu bitsin
    db = createTestDb();
    now = T0;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    useTimerStore.setState({ state: createInitialState(config), config, selectedTagId: null });
    useSettingsStore.getState().resetToDefaults();
    // Üretimdeki sıra: kaydedici önce, otomatik ilerletme sonra.
    stops = [startSessionRecorder(db), startAutoAdvance()];
  });

  afterEach(() => {
    stops.forEach((stop) => stop());
    jest.restoreAllMocks();
  });

  it('ayar kapalıyken biten faz finished kalır', async () => {
    store().start();
    now = T0 + FOCUS_MS;
    store().tick();
    await flush();

    expect(store().state.status).toBe('finished');
    expect(await allSessions()).toHaveLength(1);
  });

  it('ayar açıkken sonraki faz kendiliğinden başlar ve bitiş kaydı tam bir kez yazılır', async () => {
    useSettingsStore.getState().setAutoStartNext(true);

    store().start();
    now = T0 + FOCUS_MS;
    store().tick();
    await flush();

    expect(store().state.phase).toBe('shortBreak');
    expect(store().state.status).toBe('running');
    expect(store().state.phaseStartedAt).toBe(now);
    expect(await allSessions()).toEqual([
      expect.objectContaining({ type: 'focus', completed: true, startedAt: T0, endedAt: now }),
    ]);
  });

  it('rehidrasyon bitmeden gelen running -> finished geçişi ilerletilmez', async () => {
    useSettingsStore.getState().setAutoStartNext(true);
    jest.spyOn(useTimerStore.persist, 'hasHydrated').mockReturnValue(false);

    store().start();
    now = T0 + FOCUS_MS;
    store().tick();

    expect(store().state.phase).toBe('focus');
    expect(store().state.status).toBe('finished');
  });

  describe('titreşim', () => {
    const originalAppState = AppState.currentState as AppStateStatus;
    // `currentState` salt okunur tipli; test için doğrudan atanır ve sonda geri yüklenir.
    const setAppState = (value: AppStateStatus) =>
      Object.defineProperty(AppState, 'currentState', { value, configurable: true });
    afterAll(() => setAppState(originalAppState));

    const finishFocus = () => {
      store().start();
      now = T0 + FOCUS_MS;
      store().tick();
    };

    beforeEach(() => {
      useSettingsStore.getState().setAutoStartNext(true);
      jest.spyOn(Haptics, 'notificationAsync').mockResolvedValue();
      setAppState('active');
    });

    it('ön plandayken ve açıkken başarı titreşimi verir', () => {
      finishFocus();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Success,
      );
    });

    it('ayar kapalıysa vermez', () => {
      useSettingsStore.getState().setHapticsEnabled(false);
      finishFocus();
      expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    });

    it('arka plandayken vermez', () => {
      setAppState('background');
      finishFocus();
      expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    });
  });
});
