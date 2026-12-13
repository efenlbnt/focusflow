import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

// Zaman damgaları epoch ms (integer); gün bazlı tarihler `YYYY-MM-DD` (text).

export const SESSION_TYPES = ['focus', 'short_break', 'long_break'] as const;

export const tags = sqliteTable('tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  color: text('color').notNull(),
});

export const focusSessions = sqliteTable(
  'focus_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startedAt: integer('started_at').notNull(),
    // Oturum sürerken null.
    endedAt: integer('ended_at'),
    plannedDurationSec: integer('planned_duration_sec').notNull(),
    // Fazda fiilen geçen süre (duraklatmalar hariç).
    elapsedSec: integer('elapsed_sec').notNull(),
    type: text('type', { enum: SESSION_TYPES }).notNull(),
    tagId: integer('tag_id').references(() => tags.id, { onDelete: 'set null' }),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [
    index('focus_sessions_started_at_idx').on(table.startedAt),
    index('focus_sessions_tag_id_idx').on(table.tagId),
  ],
);

export const habits = sqliteTable('habits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  // Haftanın günleri, 0 (Pazar) – 6 (Cumartesi); JS `Date.getDay()` ile aynı.
  targetDays: text('target_days', { mode: 'json' }).$type<number[]>().notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  archivedAt: integer('archived_at'),
  createdAt: integer('created_at').notNull(),
});

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
  },
  (table) => [
    uniqueIndex('habit_logs_habit_id_date_unique').on(table.habitId, table.date),
    index('habit_logs_date_idx').on(table.date),
  ],
);

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
export type FocusSession = typeof focusSessions.$inferSelect;
export type NewFocusSession = typeof focusSessions.$inferInsert;
export type SessionType = FocusSession['type'];
export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitLog = typeof habitLogs.$inferSelect;
export type NewHabitLog = typeof habitLogs.$inferInsert;
