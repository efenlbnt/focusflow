import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';

import { db } from './client';
import migrations from './migrations/migrations';

/** Bekleyen migration'ları uygulama açılışında çalıştırır. */
export function useDatabaseMigrations() {
  return useMigrations(db, migrations);
}
