/** @jest-environment node */
import { listHabitLogsInRange, markHabitDone, type Database } from '@/db';
import { createTestDb } from '@/db/testing';
import {
  HABIT_NAME_MAX_LENGTH,
  useHabitsStore,
  validateHabitName,
  validateTargetDays,
  type HabitInput,
} from '@/features/habits';

// Yarış testi için log okumasını geciktirebilmek adına sarılır; varsayılan davranış değişmez.
jest.mock('@/db', () => {
  const actual = jest.requireActual<typeof import('@/db')>('@/db');
  return { ...actual, listHabitLogsInRange: jest.fn(actual.listHabitLogsInRange) };
});

let db: Database;

const store = () => useHabitsStore.getState();
const NOW = 1_780_000_000_000;
const TODAY = '2026-05-09';

const input = (overrides: Partial<HabitInput> = {}): HabitInput => ({
  name: 'Su iç',
  icon: '💧',
  color: '#3B82F6',
  targetDays: [1, 2, 3],
  ...overrides,
});

async function create(overrides: Partial<HabitInput> = {}) {
  const result = await store().createHabit(db, input(overrides), NOW);
  if (!result.ok) throw new Error(`createHabit failed: ${result.error}`);
  return result.habit;
}

beforeEach(() => {
  db = createTestDb();
  useHabitsStore.setState({ habits: [], archivedHabits: [], doneByHabit: {}, loaded: false });
});

describe('validateHabitName', () => {
  it('kırpar, boşu reddeder, 40 kod noktasını aşanı reddeder', () => {
    expect(validateHabitName('  Su  ')).toEqual({ ok: true, name: 'Su' });
    expect(validateHabitName('   ')).toEqual({ ok: false, error: 'empty' });
    expect(validateHabitName('📚'.repeat(HABIT_NAME_MAX_LENGTH)).ok).toBe(true);
    expect(validateHabitName('a'.repeat(HABIT_NAME_MAX_LENGTH + 1))).toEqual({
      ok: false,
      error: 'tooLong',
    });
  });
});

describe('validateTargetDays', () => {
  it('tekrarları ve 0-6 dışını atar, artan sıralar', () => {
    expect(validateTargetDays([3, 1, 3, 9, -1, 1.5, 0])).toEqual({
      ok: true,
      targetDays: [0, 1, 3],
    });
  });

  it('geçerli gün kalmazsa noDays', () => {
    expect(validateTargetDays([])).toEqual({ ok: false, error: 'noDays' });
    expect(validateTargetDays([7, -2])).toEqual({ ok: false, error: 'noDays' });
  });
});

describe('load', () => {
  it('boş DB için loaded true yapar', async () => {
    await store().load(db);
    expect(store().loaded).toBe(true);
    expect(store().habits).toEqual([]);
    expect(store().doneByHabit).toEqual({});
  });

  it('işareti olmayan alışkanlığın doneByHabit girdisi undefined', async () => {
    const a = await create();
    const b = await create({ name: 'Koş' });
    await markHabitDone(db, a.id, TODAY);
    await store().load(db);
    expect(store().doneByHabit[a.id]).toEqual(new Set([TODAY]));
    expect(store().doneByHabit[b.id]).toBeUndefined();
  });
});

describe('createHabit', () => {
  it('geçerli alışkanlığı kırpılmış ad ve sıralı günlerle ekler', async () => {
    const habit = await create({ name: '  Oku  ', targetDays: [3, 1, 1] });
    expect(habit).toMatchObject({ name: 'Oku', targetDays: [1, 3], createdAt: NOW });
    expect(store().habits.map((h) => h.id)).toEqual([habit.id]);
  });

  it('boş ve çok uzun adı reddeder, DB e yazmaz', async () => {
    expect(await store().createHabit(db, input({ name: ' ' }))).toEqual({
      ok: false,
      error: 'empty',
    });
    expect(await store().createHabit(db, input({ name: 'a'.repeat(41) }))).toEqual({
      ok: false,
      error: 'tooLong',
    });
    await store().load(db);
    expect(store().habits).toEqual([]);
  });

  it('gün yoksa noDays; ad hatası gün hatasından önce gelir', async () => {
    expect(await store().createHabit(db, input({ targetDays: [] }))).toEqual({
      ok: false,
      error: 'noDays',
    });
    expect(await store().createHabit(db, input({ name: '', targetDays: [] }))).toEqual({
      ok: false,
      error: 'empty',
    });
  });

  it('sortOrder = max+1 (arşivdekiler dahil)', async () => {
    const a = await create({ name: 'A' });
    const b = await create({ name: 'B' });
    await store().archiveHabit(db, b.id, NOW);
    const c = await create({ name: 'C' });
    expect([a.sortOrder, b.sortOrder, c.sortOrder]).toEqual([0, 1, 2]);
  });
});

describe('updateHabit', () => {
  it('yalnızca verilen alanları günceller ve doğrular', async () => {
    const habit = await create();
    const result = await store().updateHabit(db, habit.id, { name: ' Yeni ', targetDays: [5, 2] });
    expect(result).toMatchObject({ ok: true, habit: { name: 'Yeni', targetDays: [2, 5] } });
    expect(store().habits[0]).toMatchObject({ name: 'Yeni', icon: '💧' });
  });

  it('geçersiz ad/gün hatası döner ve değişiklik yapmaz', async () => {
    const habit = await create();
    expect(await store().updateHabit(db, habit.id, { name: '' })).toEqual({
      ok: false,
      error: 'empty',
    });
    expect(await store().updateHabit(db, habit.id, { targetDays: [] })).toEqual({
      ok: false,
      error: 'noDays',
    });
    await store().load(db);
    expect(store().habits[0].name).toBe('Su iç');
  });

  it('olmayan id için notFound', async () => {
    expect(await store().updateHabit(db, 999, { icon: '🎯' })).toEqual({
      ok: false,
      error: 'notFound',
    });
  });
});

describe('deleteHabit', () => {
  it('alışkanlığı ve loglarını (cascade) siler, diğerlerine dokunmaz', async () => {
    const a = await create({ name: 'A' });
    const b = await create({ name: 'B' });
    await store().toggleToday(db, a.id, TODAY);
    await store().toggleToday(db, b.id, TODAY);
    await store().deleteHabit(db, a.id);
    expect(store().habits.map((h) => h.id)).toEqual([b.id]);
    expect(store().doneByHabit[a.id]).toBeUndefined();
    expect(store().doneByHabit[b.id]).toEqual(new Set([TODAY]));
  });
});

describe('archive / unarchive', () => {
  it('listeler arasında taşır', async () => {
    const habit = await create();
    await store().archiveHabit(db, habit.id, NOW);
    expect(store().habits).toEqual([]);
    expect(store().archivedHabits).toMatchObject([{ id: habit.id, archivedAt: NOW }]);

    await store().unarchiveHabit(db, habit.id);
    expect(store().archivedHabits).toEqual([]);
    expect(store().habits.map((h) => h.id)).toEqual([habit.id]);
  });

  it('arşivlenen alışkanlığın logları korunur', async () => {
    const habit = await create();
    await store().toggleToday(db, habit.id, TODAY);
    await store().archiveHabit(db, habit.id, NOW);
    expect(store().doneByHabit[habit.id]).toEqual(new Set([TODAY]));
  });
});

describe('reorder', () => {
  it('verilen id sırasına dizer', async () => {
    const a = await create({ name: 'A' });
    const b = await create({ name: 'B' });
    const c = await create({ name: 'C' });
    await store().reorder(db, [c.id, a.id, b.id]);
    expect(store().habits.map((h) => h.name)).toEqual(['C', 'A', 'B']);
    expect(store().habits.map((h) => h.sortOrder)).toEqual([0, 1, 2]);
  });
});

describe('toggleToday', () => {
  it('işaretler ve geri alır; state ve DB tutarlı kalır', async () => {
    const habit = await create();
    expect(await store().toggleToday(db, habit.id, TODAY)).toBe(true);
    expect(store().doneByHabit[habit.id]).toEqual(new Set([TODAY]));

    await store().load(db); // DB den okunan da aynı
    expect(store().doneByHabit[habit.id]).toEqual(new Set([TODAY]));

    expect(await store().toggleToday(db, habit.id, TODAY)).toBe(false);
    expect(store().doneByHabit[habit.id]).toEqual(new Set());
    await store().load(db);
    expect(store().doneByHabit[habit.id]).toBeUndefined();
  });

  it('yalnızca o alışkanlığın set ini yeni Set ile değiştirir', async () => {
    const a = await create({ name: 'A' });
    const b = await create({ name: 'B' });
    await store().toggleToday(db, a.id, TODAY);
    await store().toggleToday(db, b.id, TODAY);
    const beforeA = store().doneByHabit[a.id];
    const beforeB = store().doneByHabit[b.id];

    await store().toggleToday(db, a.id, '2026-05-08');
    expect(store().doneByHabit[a.id]).not.toBe(beforeA);
    expect(beforeA).toEqual(new Set([TODAY])); // eski set mutasyona uğramadı
    expect(store().doneByHabit[b.id]).toBe(beforeB);
  });
});

describe('load / toggleToday yarışı', () => {
  /** Bir sonraki log okumasını, sonucunu `release` çağrılana dek tutacak şekilde geciktirir. */
  function delayNextLogRead() {
    const actual = jest.requireActual<typeof import('@/db')>('@/db').listHabitLogsInRange;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    jest.mocked(listHabitLogsInRange).mockImplementationOnce(async (...args) => {
      const rows = await actual(...args); // toggle'dan ÖNCE okunan (eski) veri
      await gate;
      return rows;
    });
    return release;
  }

  it('toggle yazımından önce okuyan load sonucu toggle durumunu ezmez', async () => {
    const habit = await create();
    const release = delayNextLogRead();

    const pendingLoad = store().load(db);
    await store().toggleToday(db, habit.id, TODAY);
    release();
    await pendingLoad;

    expect(store().doneByHabit[habit.id]).toEqual(new Set([TODAY]));
  });

  it('eski load sonucu, daha yeni load sonucunu ezmez', async () => {
    const habit = await create();
    const release = delayNextLogRead();

    const stale = store().load(db);
    await markHabitDone(db, habit.id, TODAY);
    await store().load(db);
    release();
    await stale;

    expect(store().doneByHabit[habit.id]).toEqual(new Set([TODAY]));
  });

  it('toggle, uçuştaki bir load sırasında eklenen alışkanlığı kaybettirmez', async () => {
    const first = await create({ name: 'Su iç' });
    const release = delayNextLogRead();

    const pendingCreate = store().createHabit(db, input({ name: 'Kitap oku' }), NOW);
    await store().toggleToday(db, first.id, TODAY);
    release();
    await pendingCreate;
    await new Promise((resolve) => setImmediate(resolve));

    expect(store().habits.map((h) => h.name)).toEqual(['Su iç', 'Kitap oku']);
    expect(store().doneByHabit[first.id]).toEqual(new Set([TODAY]));
  });
});
