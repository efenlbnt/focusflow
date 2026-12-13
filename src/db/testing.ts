// Yalnızca testler içindir: Node'da better-sqlite3 ile bellek içi veritabanı kurar.
// Uygulama kodundan import edilmez (better-sqlite3 bir devDependency'dir).
import path from 'path';

import BetterSqlite from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import * as schema from './schema';
import type { Database } from './types';

/** Uygulamayla aynı migration dosyaları uygulanmış, taze ve boş bir bellek içi veritabanı. */
export function createTestDb(): Database {
  const sqlite = new BetterSqlite(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), 'src/db/migrations') });
  return db;
}
