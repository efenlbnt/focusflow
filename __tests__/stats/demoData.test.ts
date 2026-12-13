/** @jest-environment node */
import { focusSessions, habitLogs, habits, tags } from '@/db';
import { createTestDb } from '@/db/testing';
import { clearAllData, seedDemoData } from '@/features/stats/demoData';

const NOW = new Date(2026, 4, 6, 15, 0).getTime();

async function counts(db: ReturnType<typeof createTestDb>) {
  return {
    sessions: (await db.select().from(focusSessions)).length,
    logs: (await db.select().from(habitLogs)).length,
    habits: (await db.select().from(habits)).length,
    tags: (await db.select().from(tags)).length,
  };
}

describe('seedDemoData', () => {
  it('deterministiktir ve gerçekçi veri üretir', async () => {
    const a = createTestDb();
    const b = createTestDb();
    await seedDemoData(a, NOW);
    await seedDemoData(b, NOW);

    const first = await counts(a);
    expect(await counts(b)).toEqual(first);
    expect(first.sessions).toBeGreaterThan(300);
    expect(first.logs).toBeGreaterThan(100);
    expect(first.habits).toBe(3);
    expect(first.tags).toBe(4);

    const rows = await a.select().from(focusSessions);
    expect(rows.every((r) => r.startedAt < NOW && r.type === 'focus')).toBe(true);
  });

  it('clearAllData tabloları boşaltır', async () => {
    const db = createTestDb();
    await seedDemoData(db, NOW);
    await clearAllData(db);
    expect(await counts(db)).toEqual({ sessions: 0, logs: 0, habits: 0, tags: 0 });
  });
});
