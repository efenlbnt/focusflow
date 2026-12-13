/** @jest-environment node */
import { createTag, listFocusSessionsInRange, type Database } from '@/db';
import { createTestDb } from '@/db/testing';
import {
  buildMissedFinishRecord,
  buildSessionRecord,
  createInitialState,
  DEFAULT_TIMER_CONFIG,
  nextPhase,
  pause,
  reset,
  resume,
  start,
  startSessionRecorder,
  tick,
  useTimerStore,
  type TimerState,
} from '@/features/timer';

const T0 = 1_700_000_000_000;
const MIN = 60_000;
const config = DEFAULT_TIMER_CONFIG;
const FOCUS_MS = config.focusSec * 1000;

const idleFocus = createInitialState(config);
const runningFocus = start(idleFocus, T0);
/** Çalışan kısa mola (bir odak atlanarak gelinir). */
const runningBreak = start(nextPhase(idleFocus, config), T0);

describe('buildSessionRecord', () => {
  it('doğal biten odak fazını completed=true ve seçili etiketle kaydeder', () => {
    const end = T0 + FOCUS_MS;

    expect(buildSessionRecord(runningFocus, tick(runningFocus, end), 7, end)).toEqual({
      startedAt: T0,
      endedAt: end,
      plannedDurationSec: config.focusSec,
      elapsedSec: config.focusSec,
      type: 'focus',
      tagId: 7,
      completed: true,
    });
  });

  it('etiket seçili değilse tagId null olur', () => {
    const end = T0 + FOCUS_MS;

    expect(buildSessionRecord(runningFocus, tick(runningFocus, end), null, end)?.tagId).toBeNull();
  });

  it('biten molayı etiketsiz kaydeder', () => {
    const end = T0 + config.shortBreakSec * 1000;

    expect(buildSessionRecord(runningBreak, tick(runningBreak, end), 7, end)).toEqual({
      startedAt: T0,
      endedAt: end,
      plannedDurationSec: config.shortBreakSec,
      elapsedSec: config.shortBreakSec,
      type: 'short_break',
      tagId: null,
      completed: true,
    });
  });

  it('uzun molayı long_break türüyle kaydeder', () => {
    const lastFocus: TimerState = {
      ...tick(runningFocus, T0 + FOCUS_MS),
      completedFocusCount: config.longBreakInterval - 1,
    };
    const longBreak = start(nextPhase(lastFocus, config), T0);
    const end = T0 + config.longBreakSec * 1000;

    expect(buildSessionRecord(longBreak, tick(longBreak, end), null, end)?.type).toBe('long_break');
  });

  it('geç fark edilen bitişte endedAt planlanan bitişi aşmaz (duraklatma dahil)', () => {
    const paused = pause(runningFocus, T0 + 5 * MIN);
    const resumed = resume(paused, T0 + 8 * MIN);
    const plannedEnd = T0 + FOCUS_MS + 3 * MIN;
    const late = plannedEnd + 2 * 60 * MIN;

    const record = buildSessionRecord(resumed, tick(resumed, late), null, late);

    expect(record).toMatchObject({
      startedAt: T0,
      endedAt: plannedEnd,
      elapsedSec: config.focusSec,
      completed: true,
    });
  });

  it('en az 60 sn sonra atlanan odağı completed=false kaydeder', () => {
    const now = T0 + 10 * MIN;

    expect(buildSessionRecord(runningFocus, nextPhase(runningFocus, config), 3, now)).toEqual({
      startedAt: T0,
      endedAt: now,
      plannedDurationSec: config.focusSec,
      elapsedSec: 600,
      type: 'focus',
      tagId: 3,
      completed: false,
    });
  });

  it('sıfırlanan odağı (duraklatılmışken de) completed=false kaydeder', () => {
    const paused = pause(runningFocus, T0 + 2 * MIN);
    const now = T0 + 30 * MIN;

    expect(buildSessionRecord(paused, reset(paused, config), null, now)).toMatchObject({
      endedAt: now,
      elapsedSec: 120,
      completed: false,
    });
  });

  it('yarıda kesilen odakta elapsedSec duraklatmaları saymaz ve aşağı yuvarlanır', () => {
    const paused = pause(runningFocus, T0 + 5 * MIN);
    const resumed = resume(paused, T0 + 8 * MIN);
    const now = T0 + 10 * MIN + 30_999;

    expect(buildSessionRecord(resumed, nextPhase(resumed, config), null, now)).toMatchObject({
      endedAt: now,
      elapsedSec: 7 * 60 + 30,
      completed: false,
    });
  });

  it('60 sn altında kesilen odağı kaydetmez; süre duraklatma hariç odak süresidir', () => {
    const skipNow = T0 + MIN - 1;
    expect(
      buildSessionRecord(runningFocus, nextPhase(runningFocus, config), null, skipNow),
    ).toBeNull();

    const paused = pause(runningFocus, T0 + 30_000);
    expect(buildSessionRecord(paused, reset(paused, config), null, T0 + 10 * MIN)).toBeNull();
  });

  it('atlanan ya da sıfırlanan molayı kaydetmez', () => {
    const now = T0 + 3 * MIN;

    expect(buildSessionRecord(runningBreak, nextPhase(runningBreak, config), null, now)).toBeNull();
    expect(buildSessionRecord(runningBreak, reset(runningBreak, config), null, now)).toBeNull();
  });

  it('süresi dolmuş faz tick görmeden atlanırsa tamamlanmış sayılır', () => {
    const now = T0 + FOCUS_MS + 5 * MIN;
    const next = nextPhase(tick(runningFocus, now), config);

    expect(buildSessionRecord(runningFocus, next, null, now)).toMatchObject({
      endedAt: T0 + FOCUS_MS,
      completed: true,
    });
  });

  it('fazı sonlandırmayan geçişler kayıt üretmez (çift kayıt yok)', () => {
    const now = T0 + 5 * MIN;
    const paused = pause(runningFocus, now);
    const finished = tick(runningFocus, T0 + FOCUS_MS);
    const later = T0 + FOCUS_MS + MIN;

    expect(buildSessionRecord(idleFocus, runningFocus, null, T0)).toBeNull();
    expect(buildSessionRecord(runningFocus, paused, null, now)).toBeNull();
    expect(buildSessionRecord(paused, resume(paused, now + MIN), null, now + MIN)).toBeNull();
    expect(buildSessionRecord(finished, nextPhase(finished, config), null, later)).toBeNull();
    expect(buildSessionRecord(finished, reset(finished, config), null, later)).toBeNull();
    // Rehidrasyon: varsayılan (idle) durumun üzerine kayıtlı durum yüklenir.
    expect(buildSessionRecord(idleFocus, runningFocus, null, later)).toBeNull();
    expect(buildSessionRecord(idleFocus, finished, null, later)).toBeNull();
  });
});

describe('buildMissedFinishRecord', () => {
  it('finished durum için tamamlanmış kayıt döndürür', () => {
    const finished = tick(runningFocus, T0 + FOCUS_MS);

    expect(buildMissedFinishRecord(finished, 2, T0 + 10 * FOCUS_MS)).toEqual({
      startedAt: T0,
      endedAt: T0 + FOCUS_MS,
      plannedDurationSec: config.focusSec,
      elapsedSec: config.focusSec,
      type: 'focus',
      tagId: 2,
      completed: true,
    });
  });

  it('finished olmayan durumlar için null döner', () => {
    expect(buildMissedFinishRecord(idleFocus, null, T0)).toBeNull();
    expect(buildMissedFinishRecord(runningFocus, null, T0 + FOCUS_MS)).toBeNull();
  });
});

describe('startSessionRecorder', () => {
  let db: Database;
  let now: number;
  let stop: (() => void) | undefined;

  const store = () => useTimerStore.getState();
  // DB yazımı asenkron; bekleyen promise'lerin tamamlanmasını bekler.
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  const allSessions = () => listFocusSessionsInRange(db, { from: 0, to: Number.MAX_SAFE_INTEGER });

  beforeEach(async () => {
    await flush(); // store rehidrasyonu bitsin
    db = createTestDb();
    now = T0;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    useTimerStore.setState({ state: createInitialState(config), config, selectedTagId: null });
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    jest.restoreAllMocks();
  });

  it('uçtan uca: başlat → süre dolsun → tick → DB’de tek satır', async () => {
    const tag = await createTag(db, { name: 'Okuma', color: '#3B82F6' });
    stop = startSessionRecorder(db);
    store().selectTag(tag.id);

    store().start();
    now = T0 + FOCUS_MS;
    store().tick();
    store().tick();
    await flush();

    expect(await allSessions()).toEqual([
      {
        id: expect.any(Number),
        startedAt: T0,
        endedAt: T0 + FOCUS_MS,
        plannedDurationSec: config.focusSec,
        elapsedSec: config.focusSec,
        type: 'focus',
        tagId: tag.id,
        completed: true,
      },
    ]);
  });

  it('biten fazdan sonraki faza geçmek ikinci satır yazmaz; mola ayrı satır olur', async () => {
    stop = startSessionRecorder(db);

    store().start();
    now = T0 + FOCUS_MS;
    store().tick();
    store().skip(); // finished → kısa mola (idle)
    store().start();
    now += config.shortBreakSec * 1000;
    store().tick();
    await flush();

    expect((await allSessions()).map(({ type, completed }) => [type, completed])).toEqual([
      ['focus', true],
      ['short_break', true],
    ]);
  });

  it('atlanan odak: 60 sn üstü completed=false yazılır, altı yazılmaz', async () => {
    stop = startSessionRecorder(db);

    store().start();
    now = T0 + 30_000;
    store().reset();
    store().start();
    now += 5 * MIN;
    store().skip();
    await flush();

    expect(await allSessions()).toEqual([
      expect.objectContaining({
        startedAt: T0 + 30_000,
        endedAt: now,
        elapsedSec: 300,
        completed: false,
      }),
    ]);
  });

  it('unsubscribe sonrası kayıt yazmaz', async () => {
    startSessionRecorder(db)();

    store().start();
    now = T0 + FOCUS_MS;
    store().tick();
    await flush();

    expect(await allSessions()).toEqual([]);
  });

  it('başlamadan önce biten fazı telafi eder ve tekrar başlatılınca çift yazmaz', async () => {
    store().start();
    now = T0 + FOCUS_MS;
    store().tick(); // kaydedici yokken finished (rehidrasyondaki tick gibi)
    now += 60 * MIN;

    startSessionRecorder(db)();
    await flush();
    startSessionRecorder(db)();
    await flush();

    expect(await allSessions()).toEqual([
      expect.objectContaining({ startedAt: T0, endedAt: T0 + FOCUS_MS, completed: true }),
    ]);
  });

  it('DB hatası fırlatmaz, console.warn ile bildirir', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    stop = startSessionRecorder(db);
    store().selectTag(999); // olmayan etiket → yabancı anahtar hatası

    store().start();
    now = T0 + FOCUS_MS;
    expect(() => store().tick()).not.toThrow();
    await flush();

    expect(warn).toHaveBeenCalledTimes(1);
    expect(await allSessions()).toEqual([]);
    expect(store().state.status).toBe('finished');
  });
});

describe('finishedAt ile bitiş zamanı', () => {
  it('duraklatmalı fazın telafi kaydı planlanan gerçek bitişi kullanır', () => {
    const paused = pause(runningFocus, T0 + 10 * MIN);
    const resumed = resume(paused, T0 + 60 * MIN);
    const finished = tick(resumed, T0 + 24 * 60 * MIN);

    expect(buildMissedFinishRecord(finished, null, T0 + 24 * 60 * MIN)?.endedAt).toBe(
      T0 + 60 * MIN + (FOCUS_MS - 10 * MIN),
    );
  });
});

describe('finishedAt olmayan eski kayıtlar', () => {
  const legacyFinished = (state: TimerState): TimerState => ({ ...state, finishedAt: null });

  it('telafi kaydı başlangıç + süreyi bitiş alır; geç fark edilirse şimdiyi aşmaz', () => {
    const finished = legacyFinished(tick(runningFocus, T0 + FOCUS_MS));

    expect(buildMissedFinishRecord(finished, null, T0 + 10 * FOCUS_MS)?.endedAt).toBe(
      T0 + FOCUS_MS,
    );
    expect(buildMissedFinishRecord(finished, null, T0 + MIN)?.endedAt).toBe(T0 + MIN);
  });

  it('telafi kaydı mola fazını etiketsiz yazar', () => {
    const finished = tick(runningBreak, T0 + config.shortBreakSec * 1000);

    expect(buildMissedFinishRecord(finished, 5, T0 + FOCUS_MS)).toMatchObject({
      type: 'short_break',
      tagId: null,
    });
  });

  it('buildSessionRecord bitiş anını planlanan bitişe sabitler', () => {
    const next = legacyFinished(tick(runningFocus, T0 + FOCUS_MS));
    const record = buildSessionRecord(runningFocus, next, null, T0 + 10 * FOCUS_MS);

    expect(record).toMatchObject({ endedAt: T0 + FOCUS_MS, completed: true });
  });
});
