// Biten (ya da yarıda kesilen) zamanlayıcı fazlarını `focus_sessions` tablosuna yazar.
// Karar saf fonksiyondadır (`buildSessionRecord`); `startSessionRecorder` yalnızca store'u dinleyip DB'ye yazar.
import {
  createFocusSession,
  listFocusSessionsInRange,
  type Database,
  type NewFocusSession,
  type SessionType,
} from '@/db';

import {
  getElapsedMs,
  getEndTimestamp,
  tick,
  type TimerPhase,
  type TimerState,
} from './timerMachine';
import { useTimerStore } from './timerStore';

/** Yarıda kesilen bir odak fazının kaydedilmesi için gereken en az odak süresi. */
export const MIN_PARTIAL_FOCUS_MS = 60_000;

const SESSION_TYPE_BY_PHASE: Record<TimerPhase, SessionType> = {
  focus: 'focus',
  shortBreak: 'short_break',
  longBreak: 'long_break',
};

/**
 * `prev → next` store geçişi bir fazı sonlandırdıysa yazılacak oturum kaydını, sonlandırmadıysa null döndürür.
 * - Süresi dolan faz (odak ya da mola): `completed: true`.
 * - Atlanan / sıfırlanan ve en az 60 sn odaklanılmış odak fazı: `completed: false`.
 * Yalnızca running/paused bir fazdan çıkış kayıt üretir; bu yüzden finished → sonraki faz geçişi
 * ya da rehidrasyondaki varsayılan (idle) → kayıtlı durum yüklemesi ikinci bir kayıt üretmez.
 */
export function buildSessionRecord(
  prev: TimerState,
  next: TimerState,
  selectedTagId: number | null,
  now: number,
): NewFocusSession | null {
  if (prev.phaseStartedAt === null) return null;
  if (prev.status !== 'running' && prev.status !== 'paused') return null;

  const base = {
    startedAt: prev.phaseStartedAt,
    plannedDurationSec: prev.phaseDurationSec,
    type: SESSION_TYPE_BY_PHASE[prev.phase],
    tagId: prev.phase === 'focus' ? selectedTagId : null,
  };

  const stillInPhase = next.phaseStartedAt === prev.phaseStartedAt;
  // Faz terk edildiyse (atla/sıfırla) ama süresi zaten dolmuşsa bu da doğal bitiştir:
  // store `skip`/`reset` önce tick'i ayrı geçiş olarak uygular; yine de doğrudan çağrılara karşı burada da tick'lenir.
  const settled = stillInPhase ? next : tick(prev, now);

  if (settled.status === 'finished') {
    // Bitiş geç fark edilmiş olabilir (uygulama kapalıyken dolan süre); planlanan bitiş anını aşma.
    return {
      ...base,
      endedAt: settled.finishedAt ?? Math.min(now, getEndTimestamp(prev) ?? now),
      elapsedSec: prev.phaseDurationSec,
      completed: true,
    };
  }

  if (stillInPhase || prev.phase !== 'focus') return null;
  const elapsedMs = getElapsedMs(prev, now);
  if (elapsedMs < MIN_PARTIAL_FOCUS_MS) return null;
  return { ...base, endedAt: now, elapsedSec: Math.floor(elapsedMs / 1000), completed: false };
}

/**
 * Kaydedici başlamadan önce (rehidrasyon sırasında) finished'a geçmiş bir faz için kayıt döndürür.
 * Bitiş anı state'teki `finishedAt`'tir; eski kayıtlarda yoksa duraklatmasız bitiş (başlangıç + süre) alınır.
 */
export function buildMissedFinishRecord(
  state: TimerState,
  selectedTagId: number | null,
  now: number,
): NewFocusSession | null {
  if (state.status !== 'finished' || state.phaseStartedAt === null) return null;
  return {
    startedAt: state.phaseStartedAt,
    endedAt:
      state.finishedAt ?? Math.min(now, state.phaseStartedAt + state.phaseDurationSec * 1000),
    plannedDurationSec: state.phaseDurationSec,
    elapsedSec: state.phaseDurationSec,
    type: SESSION_TYPE_BY_PHASE[state.phase],
    tagId: state.phase === 'focus' ? selectedTagId : null,
    completed: true,
  };
}

function warn(error: unknown): void {
  console.warn('[sessionRecorder] oturum kaydedilemedi', error);
}

/** Biten faz DB'de yoksa yazar (aynı `startedAt` + tür varsa daha önce kaydedilmiştir). */
async function recordMissedFinish(db: Database): Promise<void> {
  const { state, selectedTagId } = useTimerStore.getState();
  const record = buildMissedFinishRecord(state, selectedTagId, Date.now());
  if (!record) return;

  const existing = await listFocusSessionsInRange(db, {
    from: record.startedAt,
    to: record.startedAt + 1,
  });
  if (existing.some((session) => session.type === record.type)) return;
  await createFocusSession(db, record);
}

/**
 * Zamanlayıcı store'unu dinler ve biten fazları `db`'ye yazar; dinlemeyi bırakan fonksiyonu döndürür.
 * DB hataları yutulur (console.warn): kayıt başarısız olsa da zamanlayıcı çalışmaya devam eder.
 */
export function startSessionRecorder(db: Database): () => void {
  // Rehidrasyon biz abone olmadan bittiyse, uygulama kapalıyken dolan fazın running → finished
  // geçişini kaçırdık demektir; DB'ye bakarak telafi et. Henüz bitmediyse o geçişi abonelik yakalar.
  if (useTimerStore.persist.hasHydrated()) recordMissedFinish(db).catch(warn);

  return useTimerStore.subscribe((current, previous) => {
    if (current.state === previous.state) return;
    const record = buildSessionRecord(
      previous.state,
      current.state,
      current.selectedTagId,
      Date.now(),
    );
    if (record) createFocusSession(db, record).catch(warn);
  });
}
