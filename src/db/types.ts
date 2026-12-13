import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * Repository'lerin beklediği veritabanı tipi. Hem uygulamadaki expo-sqlite örneğini
 * hem de testlerdeki better-sqlite3 örneğini kabul eder (ikisi de senkron sürücü).
 */
export type Database = BaseSQLiteDatabase<'sync', unknown, typeof schema>;
