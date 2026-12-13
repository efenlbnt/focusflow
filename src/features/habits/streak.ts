// Alışkanlık streak mantığı (saf). Saat okunmaz: `today` tarih anahtarı (`YYYY-MM-DD`) parametredir.
// `doneDates` alışkanlığın işaretli günleri, `targetDays` hedef günleridir (0 = Pazar … 6 = Cumartesi).
// Yalnızca hedef günler sayılır: hedef dışı gün (işaretli olsa bile) streak'i ne artırır ne bozar.
import { addDays, eachDay, weekdayOf } from '@/lib/date';

export type HabitDay = {
  date: string;
  /** Gün alışkanlığın hedef günlerinden biri mi. */
  isTarget: boolean;
  /** Gün işaretli mi (hedef dışı günde yapılan işaret de `true` döner). */
  done: boolean;
};

export function isTargetDay(targetDays: readonly number[], dateKey: string): boolean {
  return targetDays.includes(weekdayOf(dateKey));
}

/** En eski işaretli gün; hiç işaret yoksa `undefined`. */
function firstDoneDate(doneDates: ReadonlySet<string>): string | undefined {
  let first: string | undefined;
  for (const date of doneDates) {
    if (first === undefined || date < first) first = date;
  }
  return first;
}

/**
 * Bugünden geriye doğru ardışık tamamlanan hedef gün sayısı.
 * Bugün henüz işaretlenmediyse streak bozulmaz: sayım dünden başlar.
 */
export function currentStreak(
  doneDates: ReadonlySet<string>,
  targetDays: readonly number[],
  today: string,
): number {
  const first = firstDoneDate(doneDates);
  if (first === undefined) return 0;

  let streak = 0;
  // `first`ten eski günlerde işaret olamaz; alt sınır döngünün her koşulda bitmesini de sağlar.
  for (
    let day = doneDates.has(today) ? today : addDays(today, -1);
    day >= first;
    day = addDays(day, -1)
  ) {
    if (!isTargetDay(targetDays, day)) continue;
    if (!doneDates.has(day)) break;
    streak += 1;
  }
  return streak;
}

/** İlk işaretli günden bugüne kadarki en uzun ardışık tamamlanan hedef gün dizisi. */
export function longestStreak(
  doneDates: ReadonlySet<string>,
  targetDays: readonly number[],
  today: string,
): number {
  const first = firstDoneDate(doneDates);
  if (first === undefined) return 0;

  let longest = 0;
  let run = 0;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (!isTargetDay(targetDays, day)) continue;
    run = doneDates.has(day) ? run + 1 : 0;
    if (run > longest) longest = run;
  }
  return longest;
}

/** `[fromKey, toKey]` aralığındaki hedef günlerden tamamlananların oranı (0–1); hedef gün yoksa 0. */
export function completionRate(
  doneDates: ReadonlySet<string>,
  targetDays: readonly number[],
  fromKey: string,
  toKey: string,
): number {
  let target = 0;
  let done = 0;
  for (const day of eachDay(fromKey, toKey)) {
    if (!isTargetDay(targetDays, day)) continue;
    target += 1;
    if (doneDates.has(day)) done += 1;
  }
  return target === 0 ? 0 : done / target;
}

/** Bugün dahil son `n` gün, eskiden yeniye. */
export function lastNDays(
  doneDates: ReadonlySet<string>,
  targetDays: readonly number[],
  today: string,
  n: number,
): HabitDay[] {
  if (n <= 0) return [];
  return eachDay(addDays(today, -(n - 1)), today).map((date) => ({
    date,
    isTarget: isTargetDay(targetDays, date),
    done: doneDates.has(date),
  }));
}
