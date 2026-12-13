/** @jest-environment node */
import {
  createFocusSession,
  createTag,
  deleteTag,
  getFocusSession,
  getTag,
  listTags,
  updateTag,
  type Database,
} from '@/db';
import { createTestDb } from '@/db/testing';

let db: Database;

beforeEach(() => {
  db = createTestDb();
});

describe('tags repository', () => {
  it('etiket oluşturur ve id ile getirir', async () => {
    const created = await createTag(db, { name: 'Okuma', color: '#ff0000' });

    expect(created).toEqual({ id: expect.any(Number), name: 'Okuma', color: '#ff0000' });
    expect(await getTag(db, created.id)).toEqual(created);
  });

  it('olmayan id için undefined döner', async () => {
    expect(await getTag(db, 999)).toBeUndefined();
  });

  it('etiketi günceller ve güncel satırı döner', async () => {
    const tag = await createTag(db, { name: 'Okuma', color: '#ff0000' });

    const updated = await updateTag(db, tag.id, { name: 'Kitap' });

    expect(updated).toEqual({ id: tag.id, name: 'Kitap', color: '#ff0000' });
    expect(await getTag(db, tag.id)).toEqual(updated);
  });

  it('olmayan etiketi güncellerken undefined döner', async () => {
    expect(await updateTag(db, 999, { name: 'Yok' })).toBeUndefined();
  });

  it('etiketi siler', async () => {
    const tag = await createTag(db, { name: 'Okuma', color: '#ff0000' });

    await deleteTag(db, tag.id);

    expect(await getTag(db, tag.id)).toBeUndefined();
    expect(await listTags(db)).toEqual([]);
  });

  it('etiketleri ada göre sıralı listeler', async () => {
    await createTag(db, { name: 'Spor', color: '#00ff00' });
    await createTag(db, { name: 'Okuma', color: '#ff0000' });
    await createTag(db, { name: 'Proje', color: '#0000ff' });

    const names = (await listTags(db)).map((tag) => tag.name);

    expect(names).toEqual(['Okuma', 'Proje', 'Spor']);
  });

  it('etiket silinince oturum kalır, tagId null olur', async () => {
    const tag = await createTag(db, { name: 'Okuma', color: '#ff0000' });
    const session = await createFocusSession(db, {
      startedAt: 1_000,
      plannedDurationSec: 1500,
      elapsedSec: 1500,
      type: 'focus',
      tagId: tag.id,
    });

    await deleteTag(db, tag.id);

    expect(await getFocusSession(db, session.id)).toEqual({ ...session, tagId: null });
  });
});
