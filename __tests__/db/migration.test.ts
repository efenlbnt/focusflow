/** @jest-environment node */
import { sql } from 'drizzle-orm';

import { createTestDb } from '@/db/testing';

describe('migration', () => {
  it('taze veritabanında dört tabloyu oluşturur', () => {
    const db = createTestDb();

    const rows = db.all<{ name: string }>(
      sql`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%' order by name`,
    );

    expect(rows.map((row) => row.name)).toEqual(['focus_sessions', 'habit_logs', 'habits', 'tags']);
  });

  it('her çağrıda birbirinden bağımsız bir veritabanı verir', () => {
    const first = createTestDb();
    const second = createTestDb();

    first.run(sql`insert into tags (name, color) values ('Okuma', '#ff0000')`);

    expect(first.all(sql`select id from tags`)).toHaveLength(1);
    expect(second.all(sql`select id from tags`)).toHaveLength(0);
  });
});
