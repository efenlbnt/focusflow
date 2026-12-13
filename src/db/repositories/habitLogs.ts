import { and, asc, eq, gte, lte } from 'drizzle-orm';

import { habitLogs, type HabitLog } from '../schema';
import type { Database } from '../types';

// Tarihler `YYYY-MM-DD` biçimindedir; bu biçimde metin sıralaması tarih sıralamasıyla aynıdır.

/** Günü yapıldı olarak işaretler; zaten işaretliyse hiçbir şey yapmaz. */
export async function markHabitDone(db: Database, habitId: number, date: string): Promise<void> {
  await db.insert(habitLogs).values({ habitId, date }).onConflictDoNothing();
}

/** Günün işaretini kaldırır; işaretli değilse hiçbir şey yapmaz. */
export async function unmarkHabitDone(db: Database, habitId: number, date: string): Promise<void> {
  await db.delete(habitLogs).where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.date, date)));
}

/**
 * Günün işaretini tersine çevirir. İşlem sonunda gün işaretliyse `true` döner.
 * Sil + ekle tek senkron transaction'dadır; eşzamanlı iki çağrı (çift dokunma) birbirinin arasına giremez.
 */
export async function toggleHabitLog(
  db: Database,
  habitId: number,
  date: string,
): Promise<boolean> {
  return db.transaction((tx) => {
    const removed = tx
      .delete(habitLogs)
      .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.date, date)))
      .returning({ id: habitLogs.id })
      .all();
    if (removed.length > 0) return false;

    tx.insert(habitLogs).values({ habitId, date }).run();
    return true;
  });
}

export type HabitLogRangeQuery = {
  /** Aralık başı, `YYYY-MM-DD` (dahil). */
  fromDate: string;
  /** Aralık sonu, `YYYY-MM-DD` (dahil). */
  toDate: string;
  /** Verilmezse tüm alışkanlıkların kayıtları döner. */
  habitId?: number;
};

/** `[fromDate, toDate]` aralığındaki kayıtlar, tarihe göre artan. */
export async function listHabitLogsInRange(
  db: Database,
  { fromDate, toDate, habitId }: HabitLogRangeQuery,
): Promise<HabitLog[]> {
  return db
    .select()
    .from(habitLogs)
    .where(
      and(
        gte(habitLogs.date, fromDate),
        lte(habitLogs.date, toDate),
        habitId === undefined ? undefined : eq(habitLogs.habitId, habitId),
      ),
    )
    .orderBy(asc(habitLogs.date), asc(habitLogs.habitId));
}
