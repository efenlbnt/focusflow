/** @jest-environment node */
import { createTestDb } from '@/db/testing';
import {
  createFocusSession,
  createHabit,
  createTag,
  listFocusSessionsInRange,
  listHabitLogsInRange,
  listHabits,
  listTags,
  markHabitDone,
} from '@/db';
import { DEFAULT_SETTINGS, exportData, importData, parseBackup } from '@/features/settings';

const T0 = 1_700_000_000_000;
const settings = { ...DEFAULT_SETTINGS, theme: 'dark' as const, focusMinutes: 40 };

async function seed(db: ReturnType<typeof createTestDb>) {
  const work = await createTag(db, { name: 'Çalışma', color: '#111111' });
  await createTag(db, { name: 'Okuma', color: '#222222' });
  await createFocusSession(db, {
    startedAt: T0,
    endedAt: T0 + 1500_000,
    plannedDurationSec: 1500,
    elapsedSec: 1500,
    type: 'focus',
    tagId: work.id,
    completed: true,
  });
  await createFocusSession(db, {
    startedAt: T0 + 2_000_000,
    plannedDurationSec: 300,
    elapsedSec: 10,
    type: 'short_break',
  });
  const run = await createHabit(db, {
    name: 'Koşu',
    icon: 'walk',
    color: '#00ff00',
    targetDays: [1, 3, 5],
    sortOrder: 1,
    createdAt: T0,
  });
  await createHabit(db, {
    name: 'Eski',
    icon: 'x',
    color: '#ff0000',
    targetDays: [],
    createdAt: T0,
    archivedAt: T0 + 5,
  });
  await markHabitDone(db, run.id, '2026-12-01');
  await markHabitDone(db, run.id, '2026-12-03');
}

const snapshot = async (db: ReturnType<typeof createTestDb>) => {
  const { exportedAt: _ignored, ...rest } = await exportData(db, settings, 0);
  return rest;
};

describe('exportData / importData', () => {
  it('boş veritabanı yedeği boş dizilerdir ve içe aktarılabilir', async () => {
    const backup = await exportData(createTestDb(), settings, T0);
    expect(backup).toEqual({
      app: 'focusflow',
      schemaVersion: 1,
      exportedAt: T0,
      settings,
      tags: [],
      focusSessions: [],
      habits: [],
      habitLogs: [],
    });
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
  });

  it("gidiş-dönüş: JSON -> parse -> boş DB'ye import -> aynı içerik", async () => {
    const source = createTestDb();
    await seed(source);
    const json = JSON.stringify(await exportData(source, settings, T0));

    const parsed = parseBackup(json);
    if (!parsed.ok) throw new Error('parse failed');
    const target = createTestDb();
    const restoredSettings = await importData(target, parsed.data);

    expect(restoredSettings).toEqual(settings);
    expect(await snapshot(target)).toEqual(await snapshot(source));
  });

  it('FK ilişkileri korunur', async () => {
    const source = createTestDb();
    await seed(source);
    const parsed = parseBackup(JSON.stringify(await exportData(source, settings, T0)));
    if (!parsed.ok) throw new Error('parse failed');
    const target = createTestDb();
    await importData(target, parsed.data);

    const [work] = (await listTags(target)).filter((t) => t.name === 'Çalışma');
    const sessions = await listFocusSessionsInRange(target, { from: 0, to: T0 * 2 });
    expect(sessions[0].tagId).toBe(work.id);
    expect(sessions[1].tagId).toBeNull();
    const [run] = (await listHabits(target)).filter((h) => h.name === 'Koşu');
    const logs = await listHabitLogsInRange(target, {
      fromDate: '2000-01-01',
      toDate: '2100-01-01',
      habitId: run.id,
    });
    expect(logs.map((l) => l.date)).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('import mevcut veriyi değiştirir', async () => {
    const source = createTestDb();
    await seed(source);
    const parsed = parseBackup(JSON.stringify(await exportData(source, settings, T0)));
    if (!parsed.ok) throw new Error('parse failed');

    const target = createTestDb();
    await createTag(target, { name: 'Silinecek', color: '#000000' });
    await importData(target, parsed.data);

    expect((await listTags(target)).map((t) => t.name).sort()).toEqual(['Okuma', 'Çalışma']);
  });

  it("bozuk yedek (FK ihlali) import'ta mevcut veriyi değiştirmez", async () => {
    const source = createTestDb();
    await seed(source);
    const backup = await exportData(source, settings, T0);
    backup.habitLogs.push({ id: 99, habitId: 12345, date: '2026-12-09' });

    const target = createTestDb();
    await createTag(target, { name: 'Kalmalı', color: '#000000' });
    await expect(importData(target, backup)).rejects.toThrow();

    expect((await listTags(target)).map((t) => t.name)).toEqual(['Kalmalı']);
    expect(await listHabits(target)).toEqual([]);
  });
});

describe('parseBackup', () => {
  const valid = async () => {
    const db = createTestDb();
    await seed(db);
    return JSON.parse(JSON.stringify(await exportData(db, settings, T0)));
  };
  const errorOf = (value: unknown) => {
    const result = parseBackup(JSON.stringify(value));
    return result.ok ? null : result.error;
  };

  it('geçerli yedeği kabul eder', async () => {
    expect(parseBackup(JSON.stringify(await valid())).ok).toBe(true);
  });

  it('invalidJson', () => {
    expect(parseBackup('{bozuk')).toEqual({ ok: false, error: 'invalidJson' });
  });

  it('wrongApp', async () => {
    expect(errorOf({ ...(await valid()), app: 'baska' })).toBe('wrongApp');
    expect(errorOf([1, 2])).toBe('wrongApp');
    expect(errorOf(null)).toBe('wrongApp');
  });

  it('unsupportedVersion', async () => {
    expect(errorOf({ ...(await valid()), schemaVersion: 2 })).toBe('unsupportedVersion');
  });

  it('invalidShape', async () => {
    const base = await valid();
    expect(errorOf({ ...base, exportedAt: 'dün' })).toBe('invalidShape');
    expect(errorOf({ ...base, tags: {} })).toBe('invalidShape');
    expect(errorOf({ ...base, tags: [{ id: 1, name: 5, color: 'x' }] })).toBe('invalidShape');
    expect(errorOf({ ...base, settings: { ...base.settings, theme: 'pembe' } })).toBe(
      'invalidShape',
    );
    expect(errorOf({ ...base, settings: { ...base.settings, reminderTime: null } })).toBe(
      'invalidShape',
    );
    expect(errorOf({ ...base, focusSessions: [{ ...base.focusSessions[0], type: 'nap' }] })).toBe(
      'invalidShape',
    );
    expect(errorOf({ ...base, habits: [{ ...base.habits[0], targetDays: ['1'] }] })).toBe(
      'invalidShape',
    );
    expect(errorOf({ ...base, habitLogs: [{ id: 1 }] })).toBe('invalidShape');
  });

  it('invalidShape: aralık dışı değerler', async () => {
    const base = await valid();
    const withReminder = (reminderTime: unknown) => ({
      ...base,
      settings: { ...base.settings, reminderTime },
    });
    expect(errorOf(withReminder({ hour: 24, minute: 0 }))).toBe('invalidShape');
    expect(errorOf(withReminder({ hour: -1, minute: 0 }))).toBe('invalidShape');
    expect(errorOf(withReminder({ hour: 8, minute: 60 }))).toBe('invalidShape');
    expect(errorOf(withReminder({ hour: 23, minute: 59 }))).toBeNull();
    expect(errorOf({ ...base, habits: [{ ...base.habits[0], targetDays: [7] }] })).toBe(
      'invalidShape',
    );
    expect(errorOf({ ...base, habits: [{ ...base.habits[0], targetDays: [-1] }] })).toBe(
      'invalidShape',
    );
    expect(errorOf({ ...base, habitLogs: [{ ...base.habitLogs[0], date: '1.12.2026' }] })).toBe(
      'invalidShape',
    );
  });
});
