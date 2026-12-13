import { asc, eq, isNull } from 'drizzle-orm';

import { habits, type Habit, type NewHabit } from '../schema';
import type { Database } from '../types';

export async function createHabit(db: Database, data: NewHabit): Promise<Habit> {
  const [row] = await db.insert(habits).values(data).returning();
  return row;
}

export async function getHabit(db: Database, id: number): Promise<Habit | undefined> {
  const [row] = await db.select().from(habits).where(eq(habits.id, id));
  return row;
}

/** Alışkanlıklar `sortOrder` sırasıyla; varsayılan olarak arşivlenmişler hariç. */
export async function listHabits(
  db: Database,
  { includeArchived = false }: { includeArchived?: boolean } = {},
): Promise<Habit[]> {
  return db
    .select()
    .from(habits)
    .where(includeArchived ? undefined : isNull(habits.archivedAt))
    .orderBy(asc(habits.sortOrder), asc(habits.id));
}

export async function updateHabit(
  db: Database,
  id: number,
  patch: Partial<Omit<NewHabit, 'id'>>,
): Promise<Habit | undefined> {
  const [row] = await db.update(habits).set(patch).where(eq(habits.id, id)).returning();
  return row;
}

/** Alışkanlığı ve (cascade ile) tüm kayıtlarını siler. */
export async function deleteHabit(db: Database, id: number): Promise<void> {
  await db.delete(habits).where(eq(habits.id, id));
}

/** `sortOrder` değerlerini verilen id sırasına göre (0'dan başlayarak) tek transaction'da günceller. */
export async function reorderHabits(db: Database, orderedIds: number[]): Promise<void> {
  db.transaction((tx) => {
    orderedIds.forEach((id, index) => {
      tx.update(habits).set({ sortOrder: index }).where(eq(habits.id, id)).run();
    });
  });
}

export async function archiveHabit(
  db: Database,
  id: number,
  now: number,
): Promise<Habit | undefined> {
  return updateHabit(db, id, { archivedAt: now });
}

export async function unarchiveHabit(db: Database, id: number): Promise<Habit | undefined> {
  return updateHabit(db, id, { archivedAt: null });
}
