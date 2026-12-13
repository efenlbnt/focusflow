/** @jest-environment node */
import { createFocusSession, createTag, getFocusSession, listTags, type Database } from '@/db';
import { createTestDb } from '@/db/testing';
import { TAG_COLORS, TAG_NAME_MAX_LENGTH, useTagsStore, validateTagName } from '@/features/tags';
import { useTimerStore } from '@/features/timer';

let db: Database;

const store = () => useTagsStore.getState();

beforeEach(async () => {
  // Zamanlayıcı store'unun rehidrasyonu bitsin (selectedTagId'yi sonradan ezmesin).
  await new Promise((resolve) => setImmediate(resolve));
  db = createTestDb();
  useTagsStore.setState({ tags: [], loaded: false });
  useTimerStore.setState({ selectedTagId: null });
});

describe('validateTagName', () => {
  it('adı kırpar', () => {
    expect(validateTagName('  Okuma  ')).toEqual({ ok: true, name: 'Okuma' });
  });

  it('boş ya da yalnızca boşluk olan adı reddeder', () => {
    expect(validateTagName('')).toEqual({ ok: false, error: 'empty' });
    expect(validateTagName('   ')).toEqual({ ok: false, error: 'empty' });
  });

  it('en çok 24 karaktere izin verir (kırpıldıktan sonra, emoji tek karakter)', () => {
    expect(validateTagName('a'.repeat(TAG_NAME_MAX_LENGTH)).ok).toBe(true);
    expect(validateTagName(` ${'a'.repeat(TAG_NAME_MAX_LENGTH)} `).ok).toBe(true);
    expect(validateTagName('📚'.repeat(TAG_NAME_MAX_LENGTH)).ok).toBe(true);
    expect(validateTagName('a'.repeat(TAG_NAME_MAX_LENGTH + 1))).toEqual({
      ok: false,
      error: 'tooLong',
    });
  });
});

describe('TAG_COLORS', () => {
  it('8 farklı hex renk içerir', () => {
    expect(new Set(TAG_COLORS).size).toBe(8);
    for (const color of TAG_COLORS) expect(color).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe('useTagsStore', () => {
  it('load DB’deki etiketleri ada göre sıralı yükler', async () => {
    await createTag(db, { name: 'Spor', color: TAG_COLORS[0] });
    await createTag(db, { name: 'Okuma', color: TAG_COLORS[1] });
    expect(store().loaded).toBe(false);

    await store().load(db);

    expect(store().loaded).toBe(true);
    expect(store().tags.map((tag) => tag.name)).toEqual(['Okuma', 'Spor']);
  });

  it('createTag kırpılmış adı DB’ye yazar ve state’i günceller', async () => {
    const result = await store().createTag(db, { name: '  Okuma ', color: TAG_COLORS[2] });

    expect(result).toEqual({
      ok: true,
      tag: { id: expect.any(Number), name: 'Okuma', color: TAG_COLORS[2] },
    });
    expect(store().tags).toEqual(await listTags(db));
    expect(store().tags).toHaveLength(1);
  });

  it('createTag geçersiz adda hata döner ve hiçbir şey yazmaz', async () => {
    expect(await store().createTag(db, { name: '  ', color: TAG_COLORS[0] })).toEqual({
      ok: false,
      error: 'empty',
    });
    expect(await store().createTag(db, { name: 'a'.repeat(25), color: TAG_COLORS[0] })).toEqual({
      ok: false,
      error: 'tooLong',
    });

    expect(store().tags).toEqual([]);
    expect(await listTags(db)).toEqual([]);
  });

  it('updateTag ad ve rengi günceller, sırayı korur', async () => {
    await store().createTag(db, { name: 'Alfa', color: TAG_COLORS[0] });
    const created = await store().createTag(db, { name: 'Beta', color: TAG_COLORS[0] });
    if (!created.ok) throw new Error('etiket oluşturulamadı');

    const result = await store().updateTag(db, created.tag.id, { name: ' Aaa ' });
    await store().updateTag(db, created.tag.id, { color: TAG_COLORS[5] });

    expect(result).toEqual({ ok: true, tag: { ...created.tag, name: 'Aaa' } });
    expect(store().tags).toEqual(await listTags(db));
    expect(store().tags.map(({ name, color }) => [name, color])).toEqual([
      ['Aaa', TAG_COLORS[5]],
      ['Alfa', TAG_COLORS[0]],
    ]);
  });

  it('updateTag geçersiz adda ya da olmayan etikette hata döner', async () => {
    const created = await store().createTag(db, { name: 'Okuma', color: TAG_COLORS[0] });
    if (!created.ok) throw new Error('etiket oluşturulamadı');

    expect(await store().updateTag(db, created.tag.id, { name: '' })).toEqual({
      ok: false,
      error: 'empty',
    });
    expect(await store().updateTag(db, 999, { name: 'Yeni' })).toEqual({
      ok: false,
      error: 'notFound',
    });
    expect(store().tags).toEqual([created.tag]);
    expect(await listTags(db)).toEqual([created.tag]);
  });

  it('deleteTag etiketi DB’den ve state’ten siler; oturumların tagId’si null olur', async () => {
    const created = await store().createTag(db, { name: 'Okuma', color: TAG_COLORS[0] });
    if (!created.ok) throw new Error('etiket oluşturulamadı');
    const session = await createFocusSession(db, {
      startedAt: 1,
      plannedDurationSec: 1500,
      elapsedSec: 1500,
      type: 'focus',
      tagId: created.tag.id,
    });

    await store().deleteTag(db, created.tag.id);

    expect(store().tags).toEqual([]);
    expect(await listTags(db)).toEqual([]);
    expect((await getFocusSession(db, session.id))?.tagId).toBeNull();
  });

  it('silinen etiket zamanlayıcıda seçiliyse seçim kaldırılır; başka etiket seçiliyse kalır', async () => {
    const a = await store().createTag(db, { name: 'A', color: TAG_COLORS[0] });
    const b = await store().createTag(db, { name: 'B', color: TAG_COLORS[1] });
    if (!a.ok || !b.ok) throw new Error('etiket oluşturulamadı');

    useTimerStore.getState().selectTag(b.tag.id);
    await store().deleteTag(db, a.tag.id);
    expect(useTimerStore.getState().selectedTagId).toBe(b.tag.id);

    await store().deleteTag(db, b.tag.id);
    expect(useTimerStore.getState().selectedTagId).toBeNull();
  });
});
