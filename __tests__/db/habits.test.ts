/** @jest-environment node */
import {
  archiveHabit,
  createHabit,
  deleteHabit,
  getHabit,
  listHabitLogsInRange,
  listHabits,
  markHabitDone,
  reorderHabits,
  unarchiveHabit,
  updateHabit,
  type Database,
  type NewHabit,
} from '@/db';
import { createTestDb } from '@/db/testing';

const NOW = 1_700_000_000_000;

let db: Database;

beforeEach(() => {
  db = createTestDb();
});

function addHabit(overrides: Partial<NewHabit> = {}) {
  return createHabit(db, {
    name: 'Su iç',
    icon: 'water',
    color: '#0000ff',
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    createdAt: NOW,
    ...overrides,
  });
}

describe('habits repository', () => {
  describe('CRUD', () => {
    it('alışkanlığı varsayılan alanlarla oluşturur ve id ile getirir', async () => {
      const created = await addHabit();

      expect(created).toEqual({
        id: expect.any(Number),
        name: 'Su iç',
        icon: 'water',
        color: '#0000ff',
        targetDays: [0, 1, 2, 3, 4, 5, 6],
        sortOrder: 0,
        archivedAt: null,
        createdAt: NOW,
      });
      expect(await getHabit(db, created.id)).toEqual(created);
    });

    it('olmayan id için undefined döner', async () => {
      expect(await getHabit(db, 999)).toBeUndefined();
    });

    it('targetDays dizi olarak gidip gelir', async () => {
      const weekdays = await addHabit({ targetDays: [1, 2, 3, 4, 5] });
      const none = await addHabit({ targetDays: [] });

      expect((await getHabit(db, weekdays.id))?.targetDays).toEqual([1, 2, 3, 4, 5]);
      expect((await getHabit(db, none.id))?.targetDays).toEqual([]);

      const updated = await updateHabit(db, weekdays.id, { targetDays: [0, 6] });

      expect(updated?.targetDays).toEqual([0, 6]);
      expect((await getHabit(db, weekdays.id))?.targetDays).toEqual([0, 6]);
    });

    it('alışkanlığı günceller ve güncel satırı döner', async () => {
      const habit = await addHabit();

      const updated = await updateHabit(db, habit.id, { name: 'Yürüyüş', icon: 'walk' });

      expect(updated).toEqual({ ...habit, name: 'Yürüyüş', icon: 'walk' });
      expect(await getHabit(db, habit.id)).toEqual(updated);
    });

    it('olmayan alışkanlığı güncellerken undefined döner', async () => {
      expect(await updateHabit(db, 999, { name: 'Yok' })).toBeUndefined();
    });

    it('alışkanlığı siler', async () => {
      const habit = await addHabit();

      await deleteHabit(db, habit.id);

      expect(await getHabit(db, habit.id)).toBeUndefined();
    });

    it('alışkanlık silinince kayıtları da silinir, diğerlerininki kalır', async () => {
      const removed = await addHabit({ name: 'Silinecek' });
      const kept = await addHabit({ name: 'Kalacak' });
      await markHabitDone(db, removed.id, '2026-01-01');
      await markHabitDone(db, removed.id, '2026-01-02');
      await markHabitDone(db, kept.id, '2026-01-01');

      await deleteHabit(db, removed.id);

      const logs = await listHabitLogsInRange(db, {
        fromDate: '2026-01-01',
        toDate: '2026-12-31',
      });
      expect(logs).toEqual([{ id: expect.any(Number), habitId: kept.id, date: '2026-01-01' }]);
    });
  });

  describe('listHabits', () => {
    it('sortOrder sırasıyla, eşitlikte id sırasıyla döner', async () => {
      const third = await addHabit({ name: 'C', sortOrder: 2 });
      const firstA = await addHabit({ name: 'A', sortOrder: 0 });
      const second = await addHabit({ name: 'B', sortOrder: 1 });
      const firstB = await addHabit({ name: 'D', sortOrder: 0 });

      expect(await listHabits(db)).toEqual([firstA, firstB, second, third]);
    });

    it('varsayılan olarak arşivlenmişleri dışarıda bırakır', async () => {
      const active = await addHabit({ name: 'Aktif' });
      await addHabit({ name: 'Arşiv', archivedAt: NOW });

      expect(await listHabits(db)).toEqual([active]);
      expect(await listHabits(db, {})).toEqual([active]);
    });

    it('includeArchived ile arşivlenmişleri de döner', async () => {
      const active = await addHabit({ name: 'Aktif', sortOrder: 1 });
      const archived = await addHabit({ name: 'Arşiv', sortOrder: 0, archivedAt: NOW });

      expect(await listHabits(db, { includeArchived: true })).toEqual([archived, active]);
    });
  });

  describe('reorderHabits', () => {
    it('sortOrder değerlerini verilen id sırasına göre 0dan başlayarak yazar', async () => {
      const a = await addHabit({ name: 'A', sortOrder: 0 });
      const b = await addHabit({ name: 'B', sortOrder: 1 });
      const c = await addHabit({ name: 'C', sortOrder: 2 });

      await reorderHabits(db, [c.id, a.id, b.id]);

      const listed = await listHabits(db);
      expect(listed.map((habit) => habit.name)).toEqual(['C', 'A', 'B']);
      expect(listed.map((habit) => habit.sortOrder)).toEqual([0, 1, 2]);
    });

    it('listede olmayan alışkanlıklara dokunmaz', async () => {
      const a = await addHabit({ name: 'A', sortOrder: 5 });
      const b = await addHabit({ name: 'B', sortOrder: 7 });

      await reorderHabits(db, [a.id]);

      expect((await getHabit(db, a.id))?.sortOrder).toBe(0);
      expect((await getHabit(db, b.id))?.sortOrder).toBe(7);
    });

    it('boş listeyle hiçbir şeyi değiştirmez', async () => {
      const a = await addHabit({ sortOrder: 3 });

      await reorderHabits(db, []);

      expect(await getHabit(db, a.id)).toEqual(a);
    });
  });

  describe('archiveHabit / unarchiveHabit', () => {
    it('arşivleme archivedAt alanına verilen zamanı yazar', async () => {
      const habit = await addHabit();

      const archived = await archiveHabit(db, habit.id, NOW + 1);

      expect(archived).toEqual({ ...habit, archivedAt: NOW + 1 });
      expect(await listHabits(db)).toEqual([]);
    });

    it('arşivden çıkarma archivedAt alanını null yapar', async () => {
      const habit = await addHabit({ archivedAt: NOW });

      const restored = await unarchiveHabit(db, habit.id);

      expect(restored).toEqual({ ...habit, archivedAt: null });
      expect(await listHabits(db)).toEqual([restored]);
    });

    it('olmayan alışkanlık için undefined döner', async () => {
      expect(await archiveHabit(db, 999, NOW)).toBeUndefined();
      expect(await unarchiveHabit(db, 999)).toBeUndefined();
    });
  });
});
