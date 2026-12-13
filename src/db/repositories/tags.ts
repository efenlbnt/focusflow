import { asc, eq } from 'drizzle-orm';

import { tags, type NewTag, type Tag } from '../schema';
import type { Database } from '../types';

export async function createTag(db: Database, data: NewTag): Promise<Tag> {
  const [row] = await db.insert(tags).values(data).returning();
  return row;
}

export async function getTag(db: Database, id: number): Promise<Tag | undefined> {
  const [row] = await db.select().from(tags).where(eq(tags.id, id));
  return row;
}

export async function listTags(db: Database): Promise<Tag[]> {
  return db.select().from(tags).orderBy(asc(tags.name));
}

export async function updateTag(
  db: Database,
  id: number,
  patch: Partial<Omit<NewTag, 'id'>>,
): Promise<Tag | undefined> {
  const [row] = await db.update(tags).set(patch).where(eq(tags.id, id)).returning();
  return row;
}

/** Etiketi siler; bu etikete bağlı oturumların `tagId` alanı null olur. */
export async function deleteTag(db: Database, id: number): Promise<void> {
  await db.delete(tags).where(eq(tags.id, id));
}
