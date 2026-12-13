import {
  focusSessions,
  habitLogs,
  habits,
  SESSION_TYPES,
  tags,
  type FocusSession,
  type Habit,
  type HabitLog,
  type Tag,
} from '@/db/schema';
import type { Database } from '@/db/types';

import type { SettingsValues } from './settingsStore';

export const BACKUP_APP = 'focusflow';
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupFile {
  app: typeof BACKUP_APP;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  /** Dışa aktarma anı, epoch ms. */
  exportedAt: number;
  settings: SettingsValues;
  tags: Tag[];
  focusSessions: FocusSession[];
  habits: Habit[];
  habitLogs: HabitLog[];
}

export type BackupParseError = 'invalidJson' | 'wrongApp' | 'unsupportedVersion' | 'invalidShape';
export type BackupParseResult =
  { ok: true; data: BackupFile } | { ok: false; error: BackupParseError };

export async function exportData(
  db: Database,
  settings: SettingsValues,
  now: number = Date.now(),
): Promise<BackupFile> {
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now,
    settings,
    tags: await db.select().from(tags).orderBy(tags.id),
    focusSessions: await db.select().from(focusSessions).orderBy(focusSessions.id),
    habits: await db.select().from(habits).orderBy(habits.id),
    habitLogs: await db.select().from(habitLogs).orderBy(habitLogs.id),
  };
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const isNullableInt = (v: unknown) => v === null || isInt(v);
const isIntIn = (v: unknown, min: number, max: number): v is number =>
  isInt(v) && v >= min && v <= max;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const isOneOf = (v: unknown, options: readonly string[]) => isStr(v) && options.includes(v);

function isSettings(v: unknown): v is SettingsValues {
  if (!isObj(v)) return false;
  const { reminderTime: rt } = v;
  return (
    isInt(v.focusMinutes) &&
    isInt(v.shortBreakMinutes) &&
    isInt(v.longBreakMinutes) &&
    isInt(v.longBreakInterval) &&
    isBool(v.autoStartNext) &&
    isBool(v.soundEnabled) &&
    isBool(v.hapticsEnabled) &&
    isOneOf(v.theme, ['system', 'light', 'dark']) &&
    isOneOf(v.language, ['system', 'tr', 'en']) &&
    isBool(v.reminderEnabled) &&
    isBool(v.onboardingCompleted) &&
    isObj(rt) &&
    isIntIn(rt.hour, 0, 23) &&
    isIntIn(rt.minute, 0, 59)
  );
}

const isTag = (v: unknown): v is Tag => isObj(v) && isInt(v.id) && isStr(v.name) && isStr(v.color);

const isSession = (v: unknown): v is FocusSession =>
  isObj(v) &&
  isInt(v.id) &&
  isInt(v.startedAt) &&
  isNullableInt(v.endedAt) &&
  isInt(v.plannedDurationSec) &&
  isInt(v.elapsedSec) &&
  isOneOf(v.type, SESSION_TYPES) &&
  isNullableInt(v.tagId) &&
  isBool(v.completed);

const isHabit = (v: unknown): v is Habit =>
  isObj(v) &&
  isInt(v.id) &&
  isStr(v.name) &&
  isStr(v.icon) &&
  isStr(v.color) &&
  Array.isArray(v.targetDays) &&
  v.targetDays.every((d) => isIntIn(d, 0, 6)) &&
  isInt(v.sortOrder) &&
  isNullableInt(v.archivedAt) &&
  isInt(v.createdAt);

const isLog = (v: unknown): v is HabitLog =>
  isObj(v) && isInt(v.id) && isInt(v.habitId) && isStr(v.date) && DATE_KEY.test(v.date);

const allOf = <T>(v: unknown, guard: (item: unknown) => item is T): v is T[] =>
  Array.isArray(v) && v.every(guard);

/** Yedek dosyası metnini doğrular. Şemadaki kısıtlar (FK vb.) `importData` transaction'ında sınanır. */
export function parseBackup(json: string): BackupParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'invalidJson' };
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) return { ok: false, error: 'wrongApp' };
  if (raw.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: 'unsupportedVersion' };
  }
  if (
    !isInt(raw.exportedAt) ||
    !isSettings(raw.settings) ||
    !allOf(raw.tags, isTag) ||
    !allOf(raw.focusSessions, isSession) ||
    !allOf(raw.habits, isHabit) ||
    !allOf(raw.habitLogs, isLog)
  ) {
    return { ok: false, error: 'invalidShape' };
  }
  return { ok: true, data: raw as unknown as BackupFile };
}

/**
 * Tüm tabloları temizleyip yedekteki satırları id'leriyle yazar; tek transaction'dır,
 * hata olursa (ör. FK ihlali) mevcut veri aynen kalır. Ayarları çağıranın uygulaması için döndürür.
 */
export async function importData(db: Database, data: BackupFile): Promise<SettingsValues> {
  db.transaction((tx) => {
    // Çocuktan ebeveyne sil; ebeveynden çocuğa yaz.
    tx.delete(habitLogs).run();
    tx.delete(focusSessions).run();
    tx.delete(habits).run();
    tx.delete(tags).run();
    // SQLite değişken sınırına takılmamak için satır satır eklenir.
    for (const row of data.tags) tx.insert(tags).values(row).run();
    for (const row of data.habits) tx.insert(habits).values(row).run();
    for (const row of data.focusSessions) tx.insert(focusSessions).values(row).run();
    for (const row of data.habitLogs) tx.insert(habitLogs).values(row).run();
  });
  return data.settings;
}
