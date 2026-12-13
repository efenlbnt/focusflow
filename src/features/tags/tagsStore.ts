// Etiket store'u. Kaynak veritabanıdır (persist yok); her değişiklikten sonra liste DB'den yeniden okunur.
// `db` parametre olarak gelir: `@/db/client` native modül yüklediği için burada import edilmez.
import { create } from 'zustand';

import {
  createTag as insertTag,
  deleteTag as removeTag,
  listTags,
  updateTag as patchTag,
  type Database,
  type Tag,
} from '@/db';
import { useTimerStore } from '@/features/timer';

/**
 * Kullanıcının etiket için seçebileceği renkler.
 * Bunlar tema token'ı değil, DB'ye yazılan kullanıcı verisidir (tema değişse de etiket rengi aynı kalır).
 * Hem açık hem koyu zeminde görünür kalan orta tonlar seçilmiştir.
 */
export const TAG_COLORS = [
  '#EF4444',
  '#F97316',
  '#D97706',
  '#22C55E',
  '#14B8A6',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
] as const;

export const TAG_NAME_MAX_LENGTH = 24;

export type TagNameError = 'empty' | 'tooLong';

export type TagNameValidation = { ok: true; name: string } | { ok: false; error: TagNameError };

/** Adı kırpar ve doğrular; geçerliyse kaydedilecek (kırpılmış) adı döndürür. */
export function validateTagName(raw: string): TagNameValidation {
  const name = raw.trim();
  if (name.length === 0) return { ok: false, error: 'empty' };
  // Karakter (kod noktası) sayılır; emoji 2 değil 1 karakterdir.
  if ([...name].length > TAG_NAME_MAX_LENGTH) return { ok: false, error: 'tooLong' };
  return { ok: true, name };
}

export type TagMutationResult =
  { ok: true; tag: Tag } | { ok: false; error: TagNameError | 'notFound' };

export interface TagsStore {
  tags: Tag[];
  /** İlk `load` tamamlandı mı. */
  loaded: boolean;
  load: (db: Database) => Promise<void>;
  createTag: (db: Database, data: { name: string; color: string }) => Promise<TagMutationResult>;
  updateTag: (
    db: Database,
    id: number,
    patch: { name?: string; color?: string },
  ) => Promise<TagMutationResult>;
  /** Etiketi siler; zamanlayıcıda seçili etiket buysa seçimi kaldırır. */
  deleteTag: (db: Database, id: number) => Promise<void>;
}

export const useTagsStore = create<TagsStore>()((set) => {
  const load = async (db: Database) => set({ tags: await listTags(db), loaded: true });

  return {
    tags: [],
    loaded: false,
    load,
    createTag: async (db, { name, color }) => {
      const validation = validateTagName(name);
      if (!validation.ok) return validation;
      const tag = await insertTag(db, { name: validation.name, color });
      await load(db);
      return { ok: true, tag };
    },
    updateTag: async (db, id, patch) => {
      const values: { name?: string; color?: string } = {};
      if (patch.name !== undefined) {
        const validation = validateTagName(patch.name);
        if (!validation.ok) return validation;
        values.name = validation.name;
      }
      if (patch.color !== undefined) values.color = patch.color;

      const tag = await patchTag(db, id, values);
      if (!tag) return { ok: false, error: 'notFound' };
      await load(db);
      return { ok: true, tag };
    },
    deleteTag: async (db, id) => {
      await removeTag(db, id);
      if (useTimerStore.getState().selectedTagId === id) useTimerStore.getState().selectTag(null);
      await load(db);
    },
  };
});
