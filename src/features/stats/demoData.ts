// Geliştirici demo verisi (README görselleri için). Yalnızca `__DEV__` butonundan çağrılır.
// Sabit tohumlu PRNG kullanır: aynı `now` ile her çalıştırma aynı veriyi üretir.
import { habitLogs, focusSessions, habits, tags, type Database } from '@/db';
import { addDays, fromDateKey, toDateKey } from '@/lib/date';

const DAYS = 365;
const SEED = 20240607;

const DEMO_TAGS = [
  { name: 'Work', color: '#3B82F6' },
  { name: 'Study', color: '#8B5CF6' },
  { name: 'Reading', color: '#22C55E' },
  { name: 'Side project', color: '#F97316' },
];

const DEMO_HABITS = [
  { name: 'Meditate', icon: '🧘', color: '#3B82F6', targetDays: [0, 1, 2, 3, 4, 5, 6], rate: 0.85 },
  { name: 'Read 20 pages', icon: '📚', color: '#8B5CF6', targetDays: [1, 2, 3, 4, 5], rate: 0.65 },
  { name: 'Workout', icon: '🏃', color: '#22C55E', targetDays: [1, 3, 5], rate: 0.5 },
];

/** mulberry32: küçük, deterministik PRNG; [0, 1) döner. */
function createRng(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Son 365 gün için odak oturumları, 4 etiket, 3 alışkanlık ve alışkanlık logları ekler (tek transaction). */
export async function seedDemoData(db: Database, now: number): Promise<void> {
  const rng = createRng(SEED);
  const todayKey = toDateKey(new Date(now));

  db.transaction((tx) => {
    const tagRows = tx.insert(tags).values(DEMO_TAGS).returning().all();
    const habitRows = tx
      .insert(habits)
      .values(
        DEMO_HABITS.map(({ name, icon, color, targetDays }, sortOrder) => ({
          name,
          icon,
          color,
          targetDays,
          sortOrder,
          createdAt: fromDateKey(addDays(todayKey, -(DAYS - 1))).getTime(),
        })),
      )
      .returning()
      .all();

    const sessionValues: (typeof focusSessions.$inferInsert)[] = [];
    const logValues: (typeof habitLogs.$inferInsert)[] = [];

    for (let offset = DAYS - 1; offset >= 0; offset--) {
      const dayKey = addDays(todayKey, -offset);
      const dayStart = fromDateKey(dayKey);
      const weekday = dayStart.getDay();
      const weekend = weekday === 0 || weekday === 6;

      // Bazı günler tamamen boş; hafta sonu daha sık.
      const emptyDay = rng() < (weekend ? 0.45 : 0.12);
      if (!emptyDay) {
        const count = 1 + Math.floor(rng() * (weekend ? 3 : 7));
        let hour = 8 + Math.floor(rng() * 3);
        for (let i = 0; i < count && hour < 22; i++) {
          const startedAt = dayStart.getTime() + (hour * 60 + Math.floor(rng() * 30)) * 60_000;
          // Gelecekteki oturum üretme (bugün için).
          if (startedAt >= now) break;
          const planned = 25 * 60;
          const completed = rng() > 0.15;
          const elapsedSec = completed ? planned : Math.floor(planned * (0.2 + rng() * 0.7));
          sessionValues.push({
            startedAt,
            endedAt: startedAt + elapsedSec * 1000,
            plannedDurationSec: planned,
            elapsedSec,
            type: 'focus',
            tagId: tagRows[Math.floor(rng() * tagRows.length)].id,
            completed,
          });
          hour += 1 + Math.floor(rng() * 3);
        }
      }

      DEMO_HABITS.forEach((demo, index) => {
        if (demo.targetDays.includes(weekday) && rng() < demo.rate) {
          logValues.push({ habitId: habitRows[index].id, date: dayKey });
        }
      });
    }

    // SQLite değişken sınırına takılmamak için parçalar halinde ekle.
    const CHUNK = 100;
    for (let i = 0; i < sessionValues.length; i += CHUNK) {
      tx.insert(focusSessions)
        .values(sessionValues.slice(i, i + CHUNK))
        .run();
    }
    for (let i = 0; i < logValues.length; i += CHUNK) {
      tx.insert(habitLogs)
        .values(logValues.slice(i, i + CHUNK))
        .run();
    }
  });
}

/** Tüm kullanıcı verisini tek transaction'da siler (oturumlar, loglar, alışkanlıklar, etiketler). */
export async function clearAllData(db: Database): Promise<void> {
  db.transaction((tx) => {
    tx.delete(habitLogs).run();
    tx.delete(focusSessions).run();
    tx.delete(habits).run();
    tx.delete(tags).run();
  });
}
