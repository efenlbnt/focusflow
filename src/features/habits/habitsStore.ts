// Alışkanlık store'u. Kaynak veritabanıdır (persist yok); alışkanlık değişikliklerinden sonra durum
// DB'den yeniden okunur. `db` parametre olarak gelir: `@/db/client` native modül yüklediği için
// burada import edilmez.
import { create } from 'zustand';

import {
  archiveHabit as archiveHabitRow,
  createHabit as insertHabit,
  deleteHabit as removeHabit,
  listHabitLogsInRange,
  listHabits,
  reorderHabits,
  toggleHabitLog,
  unarchiveHabit as unarchiveHabitRow,
  updateHabit as patchHabit,
  type Database,
  type Habit,
} from '@/db';

/**
 * Kullanıcının alışkanlık için seçebileceği renkler.
 * Bunlar tema token'ı değil, DB'ye yazılan kullanıcı verisidir (tema değişse de alışkanlık rengi aynı kalır).
 * Hem açık hem koyu zeminde görünür kalan orta tonlar seçilmiştir.
 */
export const HABIT_COLORS = [
  '#EF4444',
  '#F97316',
  '#D97706',
  '#22C55E',
  '#14B8A6',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
] as const;

/** Kullanıcının alışkanlık için seçebileceği emoji ikonlar (DB'ye yazılan kullanıcı verisi). */
export const HABIT_ICONS = [
  '💧',
  '🏃',
  '📚',
  '🧘',
  '💪',
  '🥗',
  '😴',
  '✍️',
  '🎯',
  '🎵',
  '🚶',
  '🦷',
  '💊',
  '🌱',
] as const;

export const HABIT_NAME_MAX_LENGTH = 40;

export type HabitNameError = 'empty' | 'tooLong';

export type HabitNameValidation = { ok: true; name: string } | { ok: false; error: HabitNameError };

/** Adı kırpar ve doğrular; geçerliyse kaydedilecek (kırpılmış) adı döndürür. */
export function validateHabitName(raw: string): HabitNameValidation {
  const name = raw.trim();
  if (name.length === 0) return { ok: false, error: 'empty' };
  // Karakter (kod noktası) sayılır; emoji 2 değil 1 karakterdir.
  if ([...name].length > HABIT_NAME_MAX_LENGTH) return { ok: false, error: 'tooLong' };
  return { ok: true, name };
}

export type HabitTargetDaysError = 'noDays';

export type HabitTargetDaysValidation =
  { ok: true; targetDays: number[] } | { ok: false; error: HabitTargetDaysError };

/**
 * Hedef günleri doğrular; geçerliyse kaydedilecek (tekrarsız, artan sıralı) listeyi döndürür.
 * 0–6 dışındaki değerler atılır; geriye gün kalmazsa `noDays`.
 */
export function validateTargetDays(raw: readonly number[]): HabitTargetDaysValidation {
  const targetDays = [...new Set(raw)]
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
    .sort((a, b) => a - b);
  if (targetDays.length === 0) return { ok: false, error: 'noDays' };
  return { ok: true, targetDays };
}

export type HabitInput = { name: string; icon: string; color: string; targetDays: number[] };

export type HabitMutationResult =
  | { ok: true; habit: Habit }
  | { ok: false; error: HabitNameError | HabitTargetDaysError | 'notFound' };

export interface HabitsStore {
  /** Arşivlenmemiş alışkanlıklar, `sortOrder` sırasıyla. */
  habits: Habit[];
  archivedHabits: Habit[];
  /** Alışkanlık id'si → işaretli günler (`YYYY-MM-DD`, tüm geçmiş). Hiç işareti olmayanın anahtarı yoktur. */
  doneByHabit: Record<number, ReadonlySet<string>>;
  /** İlk `load` tamamlandı mı. */
  loaded: boolean;
  load: (db: Database) => Promise<void>;
  /** Yeni alışkanlığı listenin sonuna ekler. `now` (epoch ms) `createdAt` olur. */
  createHabit: (db: Database, data: HabitInput, now?: number) => Promise<HabitMutationResult>;
  updateHabit: (
    db: Database,
    id: number,
    patch: Partial<HabitInput>,
  ) => Promise<HabitMutationResult>;
  /** Alışkanlığı ve tüm kayıtlarını kalıcı olarak siler. */
  deleteHabit: (db: Database, id: number) => Promise<void>;
  archiveHabit: (db: Database, id: number, now?: number) => Promise<void>;
  unarchiveHabit: (db: Database, id: number) => Promise<void>;
  /** Arşivlenmemiş alışkanlıkları verilen id sırasına dizer. */
  reorder: (db: Database, orderedIds: number[]) => Promise<void>;
  /** Günün işaretini tersine çevirir; işlem sonunda gün işaretliyse `true` döner. */
  toggleToday: (db: Database, habitId: number, dateKey: string) => Promise<boolean>;
}

// `YYYY-MM-DD` metin sıralamasında olası tüm tarihleri kapsayan aralık (streak için tüm geçmiş gerekir).
const ALL_DATES = { fromDate: '0000-01-01', toDate: '9999-12-31' };

export const useHabitsStore = create<HabitsStore>()((set, get) => {
  // Artan istek numarası: yalnızca en güncel `load` sonucu uygulanır; uçuştaki eski okuma
  // (ör. toggle yazımından önce başlamış) yeni durumu ezmesin.
  let loadSeq = 0;

  const load = async (db: Database) => {
    const seq = ++loadSeq;
    const [all, logs] = await Promise.all([
      listHabits(db, { includeArchived: true }),
      listHabitLogsInRange(db, ALL_DATES),
    ]);

    const doneByHabit: Record<number, Set<string>> = {};
    for (const log of logs) (doneByHabit[log.habitId] ??= new Set()).add(log.date);

    if (seq !== loadSeq) return;

    set({
      habits: all.filter((habit) => habit.archivedAt === null),
      archivedHabits: all.filter((habit) => habit.archivedAt !== null),
      doneByHabit,
      loaded: true,
    });
  };

  return {
    habits: [],
    archivedHabits: [],
    doneByHabit: {},
    loaded: false,
    load,
    createHabit: async (db, { name, icon, color, targetDays }, now = Date.now()) => {
      const nameValidation = validateHabitName(name);
      if (!nameValidation.ok) return nameValidation;
      const daysValidation = validateTargetDays(targetDays);
      if (!daysValidation.ok) return daysValidation;

      // Sıra DB'den hesaplanır (store henüz yüklenmemiş olabilir); arşivdekiler de sayılır.
      const existing = await listHabits(db, { includeArchived: true });
      const sortOrder = existing.reduce((max, habit) => Math.max(max, habit.sortOrder + 1), 0);

      const habit = await insertHabit(db, {
        name: nameValidation.name,
        icon,
        color,
        targetDays: daysValidation.targetDays,
        sortOrder,
        createdAt: now,
      });
      await load(db);
      return { ok: true, habit };
    },
    updateHabit: async (db, id, patch) => {
      const values: Partial<HabitInput> = {};
      if (patch.name !== undefined) {
        const validation = validateHabitName(patch.name);
        if (!validation.ok) return validation;
        values.name = validation.name;
      }
      if (patch.targetDays !== undefined) {
        const validation = validateTargetDays(patch.targetDays);
        if (!validation.ok) return validation;
        values.targetDays = validation.targetDays;
      }
      if (patch.icon !== undefined) values.icon = patch.icon;
      if (patch.color !== undefined) values.color = patch.color;

      const habit = await patchHabit(db, id, values);
      if (!habit) return { ok: false, error: 'notFound' };
      await load(db);
      return { ok: true, habit };
    },
    deleteHabit: async (db, id) => {
      await removeHabit(db, id);
      await load(db);
    },
    archiveHabit: async (db, id, now = Date.now()) => {
      await archiveHabitRow(db, id, now);
      await load(db);
    },
    unarchiveHabit: async (db, id) => {
      await unarchiveHabitRow(db, id);
      await load(db);
    },
    reorder: async (db, orderedIds) => {
      await reorderHabits(db, orderedIds);
      await load(db);
    },
    toggleToday: async (db, habitId, dateKey) => {
      const done = await toggleHabitLog(db, habitId, dateKey);
      // İyimser değil: durum DB'nin döndürdüğü sonuca göre hemen güncellenir.
      set((state) => {
        const dates = new Set(state.doneByHabit[habitId]);
        if (done) dates.add(dateKey);
        else dates.delete(dateKey);
        return { doneByHabit: { ...state.doneByHabit, [habitId]: dates } };
      });
      // Toggle'dan önce başlamış bir `load` eski logları yazabilir: yeni bir `load` onu geçersiz kılar
      // (daha büyük sıra numarası) ve toggle sonrası durumu, arada eklenen alışkanlıklarla birlikte okur.
      get()
        .load(db)
        .catch((error: unknown) => console.warn('Alışkanlıklar yeniden yüklenemedi', error));
      return done;
    },
  };
});
