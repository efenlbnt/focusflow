import type { Habit } from '@/db';
import {
  HEATMAP_THRESHOLDS,
  bestHabitStreak,
  focusByTag,
  focusMinutesByDay,
  habitCompletion,
  heatmapLevels,
  minutesByDayMap,
  mostProductiveHour,
  summary,
  weekRange,
  weeklyFocus,
  type StatsSession,
} from '@/features/stats/aggregate';
import { addDays } from '@/lib/date';

// Yerel saatle üretilir; testler saat diliminden bağımsız kalır.
const at = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

const session = (overrides: Partial<StatsSession> = {}): StatsSession => ({
  startedAt: at(2026, 5, 6, 10),
  elapsedSec: 1500,
  type: 'focus',
  tagId: null,
  completed: true,
  ...overrides,
});

describe('focusMinutesByDay', () => {
  it('boş veride her gün için 0 döner', () => {
    expect(focusMinutesByDay([], '2026-05-01', '2026-05-03')).toEqual([
      { date: '2026-05-01', minutes: 0 },
      { date: '2026-05-02', minutes: 0 },
      { date: '2026-05-03', minutes: 0 },
    ]);
  });

  it('molaları saymaz, yarıda kesilmiş odağı elapsedSec ile sayar', () => {
    const result = focusMinutesByDay(
      [
        session({ elapsedSec: 1500 }),
        session({ elapsedSec: 600, completed: false }),
        session({ type: 'short_break', elapsedSec: 300 }),
        session({ type: 'long_break', elapsedSec: 900 }),
      ],
      '2026-05-06',
      '2026-05-06',
    );
    expect(result).toEqual([{ date: '2026-05-06', minutes: 35 }]);
  });

  it('gün sınırında yerel güne atar (23:59 / 00:01)', () => {
    const result = focusMinutesByDay(
      [
        session({ startedAt: at(2026, 5, 6, 23, 59), elapsedSec: 600 }),
        session({ startedAt: at(2026, 5, 7, 0, 1), elapsedSec: 1200 }),
      ],
      '2026-05-06',
      '2026-05-07',
    );
    expect(result.map((d) => d.minutes)).toEqual([10, 20]);
  });

  it('aralık dışı oturumları yok sayar', () => {
    expect(
      focusMinutesByDay([session()], '2026-05-07', '2026-05-08').map((d) => d.minutes),
    ).toEqual([0, 0]);
  });
});

describe('weekRange', () => {
  // 2026-05-06 Çarşamba
  it('Pazartesi başlangıcı', () => {
    expect(weekRange('2026-05-06', 0, 1)).toEqual({ fromKey: '2026-05-04', toKey: '2026-05-10' });
  });

  it('Pazar başlangıcı', () => {
    expect(weekRange('2026-05-06', 0, 0)).toEqual({ fromKey: '2026-05-03', toKey: '2026-05-09' });
  });

  it('bugün haftanın ilk günüyse o gün başlar', () => {
    expect(weekRange('2026-05-04', 0, 1).fromKey).toBe('2026-05-04');
    expect(weekRange('2026-05-03', 0, 0).fromKey).toBe('2026-05-03');
  });

  it('bugün Pazar iken Pazartesi başlangıcı önceki Pazartesi', () => {
    expect(weekRange('2026-05-10', 0, 1)).toEqual({ fromKey: '2026-05-04', toKey: '2026-05-10' });
  });

  it('weekOffset geçen/gelecek haftayı verir', () => {
    expect(weekRange('2026-05-06', -1, 1)).toEqual({ fromKey: '2026-04-27', toKey: '2026-05-03' });
    expect(weekRange('2026-05-06', 1, 1)).toEqual({ fromKey: '2026-05-11', toKey: '2026-05-17' });
  });

  it('ay ve yıl sınırını aşar', () => {
    expect(weekRange('2026-01-01', 0, 1)).toEqual({ fromKey: '2025-12-29', toKey: '2026-01-04' });
    expect(weekRange('2026-03-01', -1, 1)).toEqual({ fromKey: '2026-02-16', toKey: '2026-02-22' });
  });
});

describe('weeklyFocus', () => {
  it('7 gün ve toplam döner', () => {
    const result = weeklyFocus(
      [session({ elapsedSec: 1500 }), session({ startedAt: at(2026, 5, 4, 9), elapsedSec: 600 })],
      '2026-05-06',
      0,
      1,
    );
    expect(result.days).toHaveLength(7);
    expect(result.days[0]).toEqual({ date: '2026-05-04', minutes: 10 });
    expect(result.days[2]).toEqual({ date: '2026-05-06', minutes: 25 });
    expect(result.totalMinutes).toBe(35);
  });

  it('boş veride toplam 0', () => {
    expect(weeklyFocus([], '2026-05-06', -1, 1).totalMinutes).toBe(0);
  });
});

describe('focusByTag', () => {
  const tags = [
    { id: 1, name: 'Kod', color: '#111' },
    { id: 2, name: 'Oku', color: '#222' },
  ];

  it('boş veride boş liste', () => {
    expect(focusByTag([], tags)).toEqual([]);
  });

  it('etikete göre toplar, azalan sıralar, etiketsizi null ile verir', () => {
    const result = focusByTag(
      [
        session({ tagId: 1, elapsedSec: 600 }),
        session({ tagId: 2, elapsedSec: 1800 }),
        session({ tagId: null, elapsedSec: 1200 }),
        session({ tagId: 1, elapsedSec: 600 }),
        session({ tagId: 2, type: 'short_break', elapsedSec: 9999 }),
      ],
      tags,
    );
    expect(result).toEqual([
      { tagId: 2, name: 'Oku', color: '#222', minutes: 30 },
      { tagId: 1, name: 'Kod', color: '#111', minutes: 20 },
      { tagId: null, name: null, color: null, minutes: 20 },
    ]);
  });

  it('silinmiş etiket id’sini etiketsiz sayar', () => {
    const result = focusByTag(
      [session({ tagId: 99, elapsedSec: 600 }), session({ tagId: null, elapsedSec: 600 })],
      tags,
    );
    expect(result).toEqual([{ tagId: null, name: null, color: null, minutes: 20 }]);
  });

  it('0 dakikalık satırları atar', () => {
    expect(focusByTag([session({ tagId: 1, elapsedSec: 10 })], tags)).toEqual([]);
  });
});

describe('heatmapLevels', () => {
  it('eşik sınırlarını doğru seviyeye koyar', () => {
    expect(HEATMAP_THRESHOLDS).toEqual([1, 25, 50, 100]);
    const minutes = new Map([
      ['2026-05-01', 0],
      ['2026-05-02', 1],
      ['2026-05-03', 24],
      ['2026-05-04', 25],
      ['2026-05-05', 49],
      ['2026-05-06', 50],
      ['2026-05-07', 99],
      ['2026-05-08', 100],
    ]);
    const levels = heatmapLevels(minutes, '2026-05-01', '2026-05-09').map((d) => d.level);
    expect(levels).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 0]);
  });

  it('365 gün uzunluğunda ve minutes taşır', () => {
    const to = '2026-05-06';
    const from = addDays(to, -364);
    const result = heatmapLevels(new Map([[to, 30]]), from, to);
    expect(result).toHaveLength(365);
    expect(result[0].date).toBe(from);
    expect(result[364]).toEqual({ date: to, level: 2, minutes: 30 });
  });

  it('minutesByDayMap ile uçtan uca çalışır', () => {
    const map = minutesByDayMap([session({ elapsedSec: 6000 })]);
    expect(heatmapLevels(map, '2026-05-06', '2026-05-06')).toEqual([
      { date: '2026-05-06', level: 4, minutes: 100 },
    ]);
  });
});

describe('mostProductiveHour', () => {
  it('veri yoksa null', () => {
    expect(mostProductiveHour([])).toBeNull();
    expect(
      mostProductiveHour([session({ type: 'short_break' }), session({ elapsedSec: 0 })]),
    ).toBeNull();
  });

  it('en çok dakika toplanan saati verir', () => {
    expect(
      mostProductiveHour([
        session({ startedAt: at(2026, 5, 6, 9), elapsedSec: 600 }),
        session({ startedAt: at(2026, 5, 7, 14), elapsedSec: 1500 }),
        session({ startedAt: at(2026, 5, 8, 14), elapsedSec: 600 }),
      ]),
    ).toBe(14);
  });

  it('saat sınırını aşan oturumu saatlere böler', () => {
    // 09:50 → 10:15: 9'a 10 dk, 10'a 15 dk
    expect(
      mostProductiveHour([session({ startedAt: at(2026, 5, 6, 9, 50), elapsedSec: 1500 })]),
    ).toBe(10);
  });

  it('molaları saymaz ve eşitlikte erken saati seçer', () => {
    expect(
      mostProductiveHour([
        session({ startedAt: at(2026, 5, 6, 16), elapsedSec: 600 }),
        session({ startedAt: at(2026, 5, 6, 8), elapsedSec: 600 }),
        session({ startedAt: at(2026, 5, 6, 3), type: 'long_break', elapsedSec: 6000 }),
      ]),
    ).toBe(8);
  });
});

describe('summary', () => {
  it('boş veride sıfırlar', () => {
    expect(summary([], '2026-05-06', 1)).toEqual({
      todayMinutes: 0,
      weekMinutes: 0,
      completedFocusCount: 0,
    });
  });

  it('bugün/hafta dakikası ve bugünkü tamamlanan odak sayısı', () => {
    const result = summary(
      [
        session({ elapsedSec: 1500 }),
        session({ elapsedSec: 600, completed: false }),
        session({ startedAt: at(2026, 5, 4, 9), elapsedSec: 1500 }),
        session({ startedAt: at(2026, 5, 3, 9), elapsedSec: 1500 }), // önceki hafta (Pzt başlangıcı)
        session({ type: 'short_break', elapsedSec: 300 }),
      ],
      '2026-05-06',
      1,
    );
    expect(result).toEqual({ todayMinutes: 35, weekMinutes: 60, completedFocusCount: 1 });
  });
});

describe('habitCompletion / bestHabitStreak', () => {
  const habit = (id: number, targetDays: number[]): Habit => ({
    id,
    name: `H${id}`,
    icon: '💧',
    color: '#111',
    targetDays,
    sortOrder: id,
    archivedAt: null,
    createdAt: 0,
  });
  const all = [habit(1, [0, 1, 2, 3, 4, 5, 6]), habit(2, [1])];

  it('boş listede boş / 0', () => {
    expect(habitCompletion([], {}, '2026-05-06', 7)).toEqual([]);
    expect(bestHabitStreak([], {}, '2026-05-06')).toBe(0);
  });

  it('son N gün için oranı hesaplar; kaydı olmayan 0', () => {
    const done = { 1: new Set(['2026-05-04', '2026-05-05', '2026-05-06', '2026-05-01']) };
    const result = habitCompletion(all, done, '2026-05-06', 4); // 05-03 .. 05-06
    expect(result[0]).toEqual({ habitId: 1, name: 'H1', icon: '💧', color: '#111', rate: 0.75 });
    expect(result[1].rate).toBe(0); // 05-04 Pazartesi hedef, işaretsiz
  });

  it('en yüksek güncel streak’i döner', () => {
    const done = { 1: new Set(['2026-05-05', '2026-05-06']), 2: new Set(['2026-05-04']) };
    expect(bestHabitStreak(all, done, '2026-05-06')).toBe(2);
  });
});
