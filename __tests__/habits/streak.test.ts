import {
  completionRate,
  currentStreak,
  isTargetDay,
  lastNDays,
  longestStreak,
} from '@/features/habits';
import { addDays } from '@/lib/date';

// 2026-05-09 Cumartesi. Haftanın günleri: 0 = Pazar … 6 = Cumartesi.
const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const TODAY = '2026-05-09';

const set = (...dates: string[]) => new Set(dates);
const run = (end: string, length: number) => Array.from({ length }, (_, i) => addDays(end, -i));

describe('isTargetDay', () => {
  it('haftanın gününe göre karar verir', () => {
    expect(isTargetDay(WEEKDAYS, '2026-05-08')).toBe(true); // Cuma
    expect(isTargetDay(WEEKDAYS, TODAY)).toBe(false); // Cumartesi
  });
});

describe('currentStreak', () => {
  it('işaret yoksa 0', () => {
    expect(currentStreak(set(), ALL, TODAY)).toBe(0);
  });

  it('bugün işaretliyse bugünden geriye sayar', () => {
    expect(currentStreak(set(...run(TODAY, 3)), ALL, TODAY)).toBe(3);
  });

  it('bugün işaretlenmediyse dünkü streak korunur, işaretlenince +1 olur', () => {
    const done = set(...run(addDays(TODAY, -1), 4));
    expect(currentStreak(done, ALL, TODAY)).toBe(4);
    done.add(TODAY);
    expect(currentStreak(done, ALL, TODAY)).toBe(5);
  });

  it('işaretlenmemiş geçmiş hedef gün streak i sıfırlar', () => {
    // Dün işaretli değil, önceki günler işaretli.
    expect(currentStreak(set(...run(addDays(TODAY, -2), 5)), ALL, TODAY)).toBe(0);
  });

  it('hedef dışı günler streak i ne bozar ne artırır', () => {
    // Hafta içi hedef: Pzt 04 - Cum 08 işaretli, 09-10 hafta sonu.
    const done = set('2026-05-04', '2026-05-05', '2026-05-06', '2026-05-07', '2026-05-08');
    expect(currentStreak(done, WEEKDAYS, TODAY)).toBe(5);
    expect(currentStreak(done, WEEKDAYS, '2026-05-10')).toBe(5);
  });

  it('Cuma -> Pazartesi geçişinde hafta içi streak i sürer', () => {
    const done = set('2026-05-07', '2026-05-08', '2026-05-11'); // Per, Cum, Pzt
    expect(currentStreak(done, WEEKDAYS, '2026-05-11')).toBe(3);
    // Pazartesi henüz işaretlenmediyse (Salı sabahı değil, Pzt günü) Cuma streak i korunur.
    expect(currentStreak(set('2026-05-07', '2026-05-08'), WEEKDAYS, '2026-05-11')).toBe(2);
  });

  it('hafta içi hedefte atlanan Pazartesi streak i bitirir', () => {
    const done = set('2026-05-07', '2026-05-08', '2026-05-12'); // Pzt 11 yok
    expect(currentStreak(done, WEEKDAYS, '2026-05-12')).toBe(1);
  });

  it('hedef dışı günde yapılan işaret sayılmaz', () => {
    const done = set('2026-05-08', '2026-05-09', '2026-05-10'); // Cum + hafta sonu
    expect(currentStreak(done, WEEKDAYS, '2026-05-10')).toBe(1);
  });

  it('boş ya da geçersiz targetDays için 0', () => {
    expect(currentStreak(set(TODAY), [], TODAY)).toBe(0);
    expect(currentStreak(set(TODAY), [7, -1], TODAY)).toBe(0);
  });

  it('gelecekteki işaretleri yok sayar', () => {
    const done = set(addDays(TODAY, 1), addDays(TODAY, 2), addDays(TODAY, -1));
    expect(currentStreak(done, ALL, TODAY)).toBe(1);
  });

  it('ay ve yıl sınırını aşar', () => {
    expect(currentStreak(set(...run('2027-01-02', 5)), ALL, '2027-01-02')).toBe(5);
    expect(currentStreak(set(...run('2026-03-02', 4)), ALL, '2026-03-02')).toBe(4);
  });
});

describe('longestStreak', () => {
  it('işaret yoksa 0', () => {
    expect(longestStreak(set(), ALL, TODAY)).toBe(0);
  });

  it('ortadaki kopukluğa rağmen en uzun diziyi bulur', () => {
    const done = set(...run('2026-05-02', 2), ...run('2026-05-08', 4)); // 2 gün, boşluk, 4 gün
    expect(longestStreak(done, ALL, TODAY)).toBe(4);
  });

  it('geçmişteki daha uzun dizi güncel diziden büyükse onu verir', () => {
    const done = set(...run('2026-04-10', 6), TODAY);
    expect(longestStreak(done, ALL, TODAY)).toBe(6);
  });

  it('hedef dışı günler diziyi bozmaz', () => {
    const done = set('2026-05-07', '2026-05-08', '2026-05-11', '2026-05-12');
    expect(longestStreak(done, WEEKDAYS, '2026-05-12')).toBe(4);
  });

  it('gelecek işaretlerini yok sayar', () => {
    const done = set(TODAY, addDays(TODAY, 1), addDays(TODAY, 2));
    expect(longestStreak(done, ALL, TODAY)).toBe(1);
  });

  it('boş targetDays için 0', () => {
    expect(longestStreak(set(TODAY), [], TODAY)).toBe(0);
  });
});

describe('completionRate', () => {
  it('uçlar dahil hedef günlere oranlar', () => {
    // 03-09 (Pzt) ... 05-09? Dar aralık: 05-04 (Pzt) - 05-10 (Paz), tüm günler hedef.
    const done = set('2026-05-04', '2026-05-05', '2026-05-10');
    expect(completionRate(done, ALL, '2026-05-04', '2026-05-10')).toBeCloseTo(3 / 7);
  });

  it('paydada yalnızca hedef günler sayılır', () => {
    const done = set('2026-05-04', '2026-05-05');
    expect(completionRate(done, WEEKDAYS, '2026-05-04', '2026-05-10')).toBeCloseTo(2 / 5);
  });

  it('hedef gün yoksa 0', () => {
    expect(completionRate(set(TODAY), [], '2026-05-04', '2026-05-10')).toBe(0);
    expect(completionRate(set(TODAY), [1], TODAY, TODAY)).toBe(0); // Cumartesi hedef değil
  });

  it('hepsi tamamsa 1', () => {
    expect(completionRate(set(TODAY), [6], TODAY, TODAY)).toBe(1);
  });
});

describe('lastNDays', () => {
  it('bugün dahil n gün, eskiden yeniye döner', () => {
    const days = lastNDays(set('2026-05-08'), WEEKDAYS, TODAY, 3);
    expect(days).toEqual([
      { date: '2026-05-07', isTarget: true, done: false },
      { date: '2026-05-08', isTarget: true, done: true },
      { date: '2026-05-09', isTarget: false, done: false },
    ]);
  });

  it('done ham işarettir: hedef dışı günde de true olabilir', () => {
    const [day] = lastNDays(set(TODAY), WEEKDAYS, TODAY, 1);
    expect(day).toEqual({ date: TODAY, isTarget: false, done: true });
  });

  it('n <= 0 için boş', () => {
    expect(lastNDays(set(), ALL, TODAY, 0)).toEqual([]);
    expect(lastNDays(set(), ALL, TODAY, -3)).toEqual([]);
  });

  it('ay sınırını aşar', () => {
    const days = lastNDays(set(), ALL, '2026-03-02', 4).map((d) => d.date);
    expect(days).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02']);
  });
});
