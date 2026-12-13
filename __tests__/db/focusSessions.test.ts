/** @jest-environment node */
import {
  createFocusSession,
  createTag,
  deleteFocusSession,
  getFocusSession,
  listFocusSessionsByTag,
  listFocusSessionsInRange,
  updateFocusSession,
  type Database,
  type NewFocusSession,
} from '@/db';
import { createTestDb } from '@/db/testing';

let db: Database;

beforeEach(() => {
  db = createTestDb();
});

function addSession(overrides: Partial<NewFocusSession> = {}) {
  return createFocusSession(db, {
    startedAt: 1_000,
    plannedDurationSec: 1500,
    elapsedSec: 1500,
    type: 'focus',
    ...overrides,
  });
}

describe('focusSessions repository', () => {
  describe('CRUD', () => {
    it('oturumu varsayılan alanlarla oluşturur ve id ile getirir', async () => {
      const created = await addSession();

      expect(created).toEqual({
        id: expect.any(Number),
        startedAt: 1_000,
        endedAt: null,
        plannedDurationSec: 1500,
        elapsedSec: 1500,
        type: 'focus',
        tagId: null,
        completed: false,
      });
      expect(await getFocusSession(db, created.id)).toEqual(created);
    });

    it('olmayan id için undefined döner', async () => {
      expect(await getFocusSession(db, 999)).toBeUndefined();
    });

    it('oturumu günceller; completed boolean olarak gidip gelir', async () => {
      const session = await addSession();

      const updated = await updateFocusSession(db, session.id, {
        endedAt: 2_500,
        completed: true,
      });

      expect(updated).toEqual({ ...session, endedAt: 2_500, completed: true });
      expect(await getFocusSession(db, session.id)).toEqual(updated);
    });

    it('olmayan oturumu güncellerken undefined döner', async () => {
      expect(await updateFocusSession(db, 999, { completed: true })).toBeUndefined();
    });

    it('oturumu siler', async () => {
      const session = await addSession();

      await deleteFocusSession(db, session.id);

      expect(await getFocusSession(db, session.id)).toBeUndefined();
    });

    it('olmayan etikete bağlı oturum oluşturmayı reddeder', async () => {
      await expect(addSession({ tagId: 999 })).rejects.toThrow();
    });
  });

  describe('listFocusSessionsInRange', () => {
    it('from dahil, to hariç olacak şekilde filtreler', async () => {
      await addSession({ startedAt: 999 });
      const atFrom = await addSession({ startedAt: 1_000 });
      const inside = await addSession({ startedAt: 1_500 });
      const justBeforeTo = await addSession({ startedAt: 1_999 });
      await addSession({ startedAt: 2_000 });

      const result = await listFocusSessionsInRange(db, { from: 1_000, to: 2_000 });

      expect(result).toEqual([atFrom, inside, justBeforeTo]);
    });

    it('startedAt artan sırayla döner', async () => {
      await addSession({ startedAt: 3_000 });
      await addSession({ startedAt: 1_000 });
      await addSession({ startedAt: 2_000 });

      const result = await listFocusSessionsInRange(db, { from: 0, to: 10_000 });

      expect(result.map((session) => session.startedAt)).toEqual([1_000, 2_000, 3_000]);
    });

    it('varsayılan olarak tamamlanmamış oturumları da döner', async () => {
      await addSession({ startedAt: 1_000, completed: true });
      await addSession({ startedAt: 2_000, completed: false });

      expect(await listFocusSessionsInRange(db, { from: 0, to: 10_000 })).toHaveLength(2);
    });

    it('completedOnly ile yalnızca tamamlanmış oturumları döner', async () => {
      const done = await addSession({ startedAt: 1_000, completed: true });
      await addSession({ startedAt: 2_000, completed: false });

      const result = await listFocusSessionsInRange(db, {
        from: 0,
        to: 10_000,
        completedOnly: true,
      });

      expect(result).toEqual([done]);
    });

    it('tagId ile yalnızca o etiketin oturumlarını döner', async () => {
      const reading = await createTag(db, { name: 'Okuma', color: '#ff0000' });
      const sport = await createTag(db, { name: 'Spor', color: '#00ff00' });
      const tagged = await addSession({ startedAt: 1_000, tagId: reading.id });
      await addSession({ startedAt: 2_000, tagId: sport.id });
      await addSession({ startedAt: 3_000 });

      const result = await listFocusSessionsInRange(db, {
        from: 0,
        to: 10_000,
        tagId: reading.id,
      });

      expect(result).toEqual([tagged]);
    });

    it('filtreleri birlikte uygular', async () => {
      const tag = await createTag(db, { name: 'Okuma', color: '#ff0000' });
      const match = await addSession({ startedAt: 1_000, tagId: tag.id, completed: true });
      await addSession({ startedAt: 1_100, tagId: tag.id, completed: false });
      await addSession({ startedAt: 1_200, completed: true });
      await addSession({ startedAt: 5_000, tagId: tag.id, completed: true });

      const result = await listFocusSessionsInRange(db, {
        from: 1_000,
        to: 2_000,
        completedOnly: true,
        tagId: tag.id,
      });

      expect(result).toEqual([match]);
    });

    it('eşleşme yoksa boş dizi döner', async () => {
      await addSession({ startedAt: 1_000 });

      expect(await listFocusSessionsInRange(db, { from: 5_000, to: 6_000 })).toEqual([]);
    });
  });

  describe('listFocusSessionsByTag', () => {
    it('etiketin tüm oturumlarını startedAt artan sırayla döner', async () => {
      const reading = await createTag(db, { name: 'Okuma', color: '#ff0000' });
      const sport = await createTag(db, { name: 'Spor', color: '#00ff00' });
      const later = await addSession({ startedAt: 3_000, tagId: reading.id });
      const earlier = await addSession({ startedAt: 1_000, tagId: reading.id });
      await addSession({ startedAt: 2_000, tagId: sport.id });
      await addSession({ startedAt: 2_500 });

      expect(await listFocusSessionsByTag(db, reading.id)).toEqual([earlier, later]);
    });

    it('oturumu olmayan etiket için boş dizi döner', async () => {
      const tag = await createTag(db, { name: 'Okuma', color: '#ff0000' });

      expect(await listFocusSessionsByTag(db, tag.id)).toEqual([]);
    });
  });
});
