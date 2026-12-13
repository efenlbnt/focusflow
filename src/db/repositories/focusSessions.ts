import { and, asc, eq, gte, lt } from 'drizzle-orm';

import { focusSessions, type FocusSession, type NewFocusSession } from '../schema';
import type { Database } from '../types';

export async function createFocusSession(
  db: Database,
  data: NewFocusSession,
): Promise<FocusSession> {
  const [row] = await db.insert(focusSessions).values(data).returning();
  return row;
}

export async function getFocusSession(db: Database, id: number): Promise<FocusSession | undefined> {
  const [row] = await db.select().from(focusSessions).where(eq(focusSessions.id, id));
  return row;
}

export async function updateFocusSession(
  db: Database,
  id: number,
  patch: Partial<Omit<NewFocusSession, 'id'>>,
): Promise<FocusSession | undefined> {
  const [row] = await db
    .update(focusSessions)
    .set(patch)
    .where(eq(focusSessions.id, id))
    .returning();
  return row;
}

export async function deleteFocusSession(db: Database, id: number): Promise<void> {
  await db.delete(focusSessions).where(eq(focusSessions.id, id));
}

export type FocusSessionRangeQuery = {
  /** Aralık başı, epoch ms (dahil). */
  from: number;
  /** Aralık sonu, epoch ms (hariç). */
  to: number;
  /** true ise yalnızca tamamlanmış oturumlar. */
  completedOnly?: boolean;
  tagId?: number;
};

/** `startedAt` değeri `[from, to)` aralığına düşen oturumlar, eskiden yeniye. */
export async function listFocusSessionsInRange(
  db: Database,
  { from, to, completedOnly = false, tagId }: FocusSessionRangeQuery,
): Promise<FocusSession[]> {
  return db
    .select()
    .from(focusSessions)
    .where(
      and(
        gte(focusSessions.startedAt, from),
        lt(focusSessions.startedAt, to),
        completedOnly ? eq(focusSessions.completed, true) : undefined,
        tagId === undefined ? undefined : eq(focusSessions.tagId, tagId),
      ),
    )
    .orderBy(asc(focusSessions.startedAt));
}

/** Bir etikete ait tüm oturumlar, eskiden yeniye. */
export async function listFocusSessionsByTag(db: Database, tagId: number): Promise<FocusSession[]> {
  return db
    .select()
    .from(focusSessions)
    .where(eq(focusSessions.tagId, tagId))
    .orderBy(asc(focusSessions.startedAt));
}
