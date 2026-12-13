// İstatistik toplama fonksiyonları (saf). Saat okunmaz: `todayKey` (`YYYY-MM-DD`, yerel gün) parametredir.
//
// Odak süresi = yalnızca `type === 'focus'` oturumların `elapsedSec` toplamı (duraklatma hariç;
// tamamlanmış ve yarıda kesilmiş odaklar dahil, molalar hariç). Oturum, `startedAt` anının YEREL
// gününe atanır. Dakikalar gün/etiket toplamı üzerinden yuvarlanır (oturum başına değil).
import type { Habit, FocusSession, Tag } from '@/db';
import { completionRate, currentStreak } from '@/features/habits/streak';
import { addDays, eachDay, toDateKey, weekdayOf } from '@/lib/date';

export type StatsSession = Pick<
  FocusSession,
  'startedAt' | 'elapsedSec' | 'type' | 'tagId' | 'completed'
>;

export type WeekStartsOn = 0 | 1;

export type DayMinutes = { date: string; minutes: number };

const secToMinutes = (sec: number) => Math.round(sec / 60);

function isFocus(session: StatsSession): boolean {
  return session.type === 'focus';
}

/** Gün anahtarı → toplam odak saniyesi (yalnızca odak oturumları). */
function secondsByDay(sessions: readonly StatsSession[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const session of sessions) {
    if (!isFocus(session)) continue;
    const key = toDateKey(new Date(session.startedAt));
    map.set(key, (map.get(key) ?? 0) + session.elapsedSec);
  }
  return map;
}

/** Gün anahtarı → odak dakikası; ısı haritası girdisi olarak da kullanılır. */
export function minutesByDayMap(sessions: readonly StatsSession[]): Map<string, number> {
  const result = new Map<string, number>();
  for (const [key, sec] of secondsByDay(sessions)) result.set(key, secToMinutes(sec));
  return result;
}

/** `[fromKey, toKey]` aralığındaki her gün için odak dakikası (verisiz gün 0), eskiden yeniye. */
export function focusMinutesByDay(
  sessions: readonly StatsSession[],
  fromKey: string,
  toKey: string,
): DayMinutes[] {
  const seconds = secondsByDay(sessions);
  return eachDay(fromKey, toKey).map((date) => ({
    date,
    minutes: secToMinutes(seconds.get(date) ?? 0),
  }));
}

/** `weekOffset` 0 = bu hafta, -1 = geçen hafta. Hafta `weekStartsOn` gününde başlar (0 Pazar, 1 Pazartesi). */
export function weekRange(
  todayKey: string,
  weekOffset: number,
  weekStartsOn: WeekStartsOn,
): { fromKey: string; toKey: string } {
  const sinceStart = (weekdayOf(todayKey) - weekStartsOn + 7) % 7;
  const fromKey = addDays(todayKey, -sinceStart + weekOffset * 7);
  return { fromKey, toKey: addDays(fromKey, 6) };
}

export type WeeklyFocus = {
  fromKey: string;
  toKey: string;
  /** 7 gün, haftanın ilk gününden başlayarak. */
  days: DayMinutes[];
  totalMinutes: number;
};

export function weeklyFocus(
  sessions: readonly StatsSession[],
  todayKey: string,
  weekOffset: number,
  weekStartsOn: WeekStartsOn,
): WeeklyFocus {
  const { fromKey, toKey } = weekRange(todayKey, weekOffset, weekStartsOn);
  const days = focusMinutesByDay(sessions, fromKey, toKey);
  return { fromKey, toKey, days, totalMinutes: days.reduce((sum, day) => sum + day.minutes, 0) };
}

export type TagFocus = {
  tagId: number | null;
  name: string | null;
  color: string | null;
  minutes: number;
};

/**
 * Etiket bazlı odak dağılımı, dakikaya göre azalan. Etiketsiz oturumlar `tagId: null` satırında toplanır;
 * `tags` içinde bulunmayan (silinmiş) etiket id'leri de etiketsiz sayılır. Süresi 0 olan satırlar atılır.
 */
export function focusByTag(
  sessions: readonly StatsSession[],
  tags: readonly Pick<Tag, 'id' | 'name' | 'color'>[],
): TagFocus[] {
  const known = new Map(tags.map((tag) => [tag.id, tag]));
  const seconds = new Map<number | null, number>();
  for (const session of sessions) {
    if (!isFocus(session)) continue;
    const tagId = session.tagId !== null && known.has(session.tagId) ? session.tagId : null;
    seconds.set(tagId, (seconds.get(tagId) ?? 0) + session.elapsedSec);
  }

  const rows: TagFocus[] = [];
  for (const [tagId, sec] of seconds) {
    const minutes = secToMinutes(sec);
    if (minutes === 0) continue;
    const tag = tagId === null ? undefined : known.get(tagId);
    rows.push({ tagId, name: tag?.name ?? null, color: tag?.color ?? null, minutes });
  }
  return rows.sort((a, b) => b.minutes - a.minutes);
}

/**
 * Isı haritası seviyelerinin alt sınırları (dakika): seviye 1 ≥ 1, 2 ≥ 25, 3 ≥ 50, 4 ≥ 100.
 * Gerekçe: 25 dk bir pomodoro, 50 dk iki pomodoro; 100+ dk "yoğun gün". Sabit eşikler, kullanıcının
 * kendi geçmişine göre değişen (yüzdelik) eşiklere kıyasla günleri zamanda karşılaştırılabilir tutar.
 */
export const HEATMAP_THRESHOLDS = [1, 25, 50, 100] as const;

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

export type HeatmapDay = { date: string; level: HeatmapLevel; minutes: number };

export function heatmapLevel(minutes: number): HeatmapLevel {
  let level: HeatmapLevel = 0;
  HEATMAP_THRESHOLDS.forEach((threshold, index) => {
    if (minutes >= threshold) level = (index + 1) as HeatmapLevel;
  });
  return level;
}

export function heatmapLevels(
  minutesByDay: ReadonlyMap<string, number>,
  fromKey: string,
  toKey: string,
): HeatmapDay[] {
  return eachDay(fromKey, toKey).map((date) => {
    const minutes = minutesByDay.get(date) ?? 0;
    return { date, level: heatmapLevel(minutes), minutes };
  });
}

/**
 * Odak süresinin en çok toplandığı yerel saat (0–23); veri yoksa `null`; eşitlikte erken saat.
 * Oturum saat sınırını aşarsa süre (`elapsedSec`) başlangıçtan itibaren saatlere bölünür.
 * Not: duraklatmalar bilinmediği için süre, başlangıçtan kesintisiz aktığı varsayılarak dağıtılır.
 */
export function mostProductiveHour(sessions: readonly StatsSession[]): number | null {
  const ms = new Array<number>(24).fill(0);
  for (const session of sessions) {
    if (!isFocus(session) || session.elapsedSec <= 0) continue;
    let cursor = session.startedAt;
    const end = session.startedAt + session.elapsedSec * 1000;
    while (cursor < end) {
      const date = new Date(cursor);
      const nextHour = new Date(cursor);
      nextHour.setHours(date.getHours() + 1, 0, 0, 0);
      // Güvenlik: DST gibi durumlarda ilerleme garanti edilsin.
      const boundary = Math.max(nextHour.getTime(), cursor + 1);
      const slice = Math.min(boundary, end) - cursor;
      ms[date.getHours()] += slice;
      cursor += slice;
    }
  }

  let best: number | null = null;
  let bestMs = 0;
  ms.forEach((value, hour) => {
    if (value > bestMs) {
      bestMs = value;
      best = hour;
    }
  });
  return best;
}

export type StatsSummary = {
  todayMinutes: number;
  weekMinutes: number;
  /** Bugün tamamlanan odak oturumu sayısı. */
  completedFocusCount: number;
};

export function summary(
  sessions: readonly StatsSession[],
  todayKey: string,
  weekStartsOn: WeekStartsOn,
): StatsSummary {
  const week = weeklyFocus(sessions, todayKey, 0, weekStartsOn);
  const completedFocusCount = sessions.filter(
    (s) => isFocus(s) && s.completed && toDateKey(new Date(s.startedAt)) === todayKey,
  ).length;
  return {
    todayMinutes: focusMinutesByDay(sessions, todayKey, todayKey)[0].minutes,
    weekMinutes: week.totalMinutes,
    completedFocusCount,
  };
}

export type HabitCompletion = {
  habitId: number;
  name: string;
  icon: string;
  color: string;
  /** 0–1 */
  rate: number;
};

type DoneByHabit = Readonly<Record<number, ReadonlySet<string>>>;

const NO_DATES: ReadonlySet<string> = new Set();

/** Bugün dahil son `days` gün için her alışkanlığın hedef gün tamamlanma oranı. */
export function habitCompletion(
  habits: readonly Habit[],
  doneByHabit: DoneByHabit,
  todayKey: string,
  days: number,
): HabitCompletion[] {
  const fromKey = addDays(todayKey, -(days - 1));
  return habits.map((habit) => ({
    habitId: habit.id,
    name: habit.name,
    icon: habit.icon,
    color: habit.color,
    rate: completionRate(doneByHabit[habit.id] ?? NO_DATES, habit.targetDays, fromKey, todayKey),
  }));
}

/** Alışkanlıklar arasındaki en yüksek güncel streak; alışkanlık yoksa 0. */
export function bestHabitStreak(
  habits: readonly Habit[],
  doneByHabit: DoneByHabit,
  todayKey: string,
): number {
  return habits.reduce(
    (best, habit) =>
      Math.max(best, currentStreak(doneByHabit[habit.id] ?? NO_DATES, habit.targetDays, todayKey)),
    0,
  );
}
