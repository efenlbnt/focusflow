/** @jest-environment node */
import {
  createHabit,
  habitLogs,
  listHabitLogsInRange,
  markHabitDone,
  toggleHabitLog,
  unmarkHabitDone,
  type Database,
} from '@/db';
import { createTestDb } from '@/db/testing';

const ALL_YEAR = { fromDate: '2026-01-01', toDate: '2026-12-31' };

let db: Database;
let habitId: number;

function addHabit(name: string) {
  return createHabit(db, {
    name,
    icon: 'water',
    color: '#0000ff',
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    createdAt: 1_700_000_000_000,
  });
}

beforeEach(async () => {
  db = createTestDb();
  habitId = (await addHabit('Su iç')).id;
});

describe('habitLogs repository', () => {
  describe('markHabitDone / unmarkHabitDone', () => {
    it('günü işaretler', async () => {
      await markHabitDone(db, habitId, '2026-03-10');

      expect(await listHabitLogsInRange(db, ALL_YEAR)).toEqual([
        { id: expect.any(Number), habitId, date: '2026-03-10' },
      ]);
    });

    it('markHabitDone idempotenttir: aynı güne ikinci kayıt oluşmaz', async () => {
      await markHabitDone(db, habitId, '2026-03-10');
      await markHabitDone(db, habitId, '2026-03-10');

      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(1);
    });

    it('işareti kaldırır, diğer günlere dokunmaz', async () => {
      await markHabitDone(db, habitId, '2026-03-10');
      await markHabitDone(db, habitId, '2026-03-11');

      await unmarkHabitDone(db, habitId, '2026-03-10');

      const dates = (await listHabitLogsInRange(db, ALL_YEAR)).map((log) => log.date);
      expect(dates).toEqual(['2026-03-11']);
    });

    it('unmarkHabitDone idempotenttir: işaretli olmayan günde hata vermez', async () => {
      await markHabitDone(db, habitId, '2026-03-11');

      await unmarkHabitDone(db, habitId, '2026-03-10');
      await unmarkHabitDone(db, habitId, '2026-03-10');

      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(1);
    });

    it('yalnızca verilen alışkanlığın işaretini kaldırır', async () => {
      const other = await addHabit('Yürüyüş');
      await markHabitDone(db, habitId, '2026-03-10');
      await markHabitDone(db, other.id, '2026-03-10');

      await unmarkHabitDone(db, habitId, '2026-03-10');

      const logs = await listHabitLogsInRange(db, ALL_YEAR);
      expect(logs.map((log) => log.habitId)).toEqual([other.id]);
    });

    it('olmayan alışkanlık için kayıt oluşturmayı reddeder', async () => {
      await expect(markHabitDone(db, 999, '2026-03-10')).rejects.toThrow();
    });
  });

  describe('(habitId, date) unique kısıtı', () => {
    it('aynı alışkanlık ve güne doğrudan ikinci satır eklenemez', async () => {
      await markHabitDone(db, habitId, '2026-03-10');

      expect(() => db.insert(habitLogs).values({ habitId, date: '2026-03-10' }).run()).toThrow(
        /UNIQUE/i,
      );
      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(1);
    });

    it('farklı alışkanlıklar aynı günü işaretleyebilir', async () => {
      const other = await addHabit('Yürüyüş');

      await markHabitDone(db, habitId, '2026-03-10');
      await markHabitDone(db, other.id, '2026-03-10');

      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(2);
    });
  });

  describe('toggleHabitLog', () => {
    it('işaretli değilse işaretler ve true döner', async () => {
      expect(await toggleHabitLog(db, habitId, '2026-03-10')).toBe(true);
      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(1);
    });

    it('işaretliyse kaldırır ve false döner', async () => {
      await markHabitDone(db, habitId, '2026-03-10');

      expect(await toggleHabitLog(db, habitId, '2026-03-10')).toBe(false);
      expect(await listHabitLogsInRange(db, ALL_YEAR)).toEqual([]);
    });

    it('art arda çağrılarda true / false / true döner ve tek kayıt bırakır', async () => {
      expect(await toggleHabitLog(db, habitId, '2026-03-10')).toBe(true);
      expect(await toggleHabitLog(db, habitId, '2026-03-10')).toBe(false);
      expect(await toggleHabitLog(db, habitId, '2026-03-10')).toBe(true);

      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(1);
    });

    it('eşzamanlı iki çağrı (çift dokunma) birbirini götürür', async () => {
      const results = await Promise.all([
        toggleHabitLog(db, habitId, '2026-03-10'),
        toggleHabitLog(db, habitId, '2026-03-10'),
      ]);

      expect(results).toEqual([true, false]);
      expect(await listHabitLogsInRange(db, ALL_YEAR)).toEqual([]);
    });
  });

  describe('listHabitLogsInRange', () => {
    it('iki uç da dahil olacak şekilde filtreler', async () => {
      for (const date of ['2026-02-28', '2026-03-01', '2026-03-15', '2026-03-31', '2026-04-01']) {
        await markHabitDone(db, habitId, date);
      }

      const logs = await listHabitLogsInRange(db, {
        fromDate: '2026-03-01',
        toDate: '2026-03-31',
      });

      expect(logs.map((log) => log.date)).toEqual(['2026-03-01', '2026-03-15', '2026-03-31']);
    });

    it('fromDate ile toDate aynıysa o günün kayıtlarını döner', async () => {
      await markHabitDone(db, habitId, '2026-03-09');
      await markHabitDone(db, habitId, '2026-03-10');
      await markHabitDone(db, habitId, '2026-03-11');

      const logs = await listHabitLogsInRange(db, {
        fromDate: '2026-03-10',
        toDate: '2026-03-10',
      });

      expect(logs.map((log) => log.date)).toEqual(['2026-03-10']);
    });

    it('habitId verilmezse tüm alışkanlıkları, verilirse yalnızca onu döner', async () => {
      const other = await addHabit('Yürüyüş');
      await markHabitDone(db, habitId, '2026-03-10');
      await markHabitDone(db, other.id, '2026-03-10');
      await markHabitDone(db, other.id, '2026-03-11');

      expect(await listHabitLogsInRange(db, ALL_YEAR)).toHaveLength(3);

      const filtered = await listHabitLogsInRange(db, { ...ALL_YEAR, habitId: other.id });
      expect(filtered.map((log) => [log.habitId, log.date])).toEqual([
        [other.id, '2026-03-10'],
        [other.id, '2026-03-11'],
      ]);
    });

    it('tarihe, eşitlikte habitId değerine göre artan sıralar', async () => {
      const other = await addHabit('Yürüyüş');
      await markHabitDone(db, other.id, '2026-03-11');
      await markHabitDone(db, other.id, '2026-03-10');
      await markHabitDone(db, habitId, '2026-03-11');
      await markHabitDone(db, habitId, '2026-03-10');

      const logs = await listHabitLogsInRange(db, ALL_YEAR);

      expect(logs.map((log) => [log.date, log.habitId])).toEqual([
        ['2026-03-10', habitId],
        ['2026-03-10', other.id],
        ['2026-03-11', habitId],
        ['2026-03-11', other.id],
      ]);
    });

    it('eşleşme yoksa boş dizi döner', async () => {
      await markHabitDone(db, habitId, '2026-03-10');

      expect(
        await listHabitLogsInRange(db, { fromDate: '2027-01-01', toDate: '2027-12-31' }),
      ).toEqual([]);
    });
  });
});
