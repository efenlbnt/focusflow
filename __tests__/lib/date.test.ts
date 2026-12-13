import { addDays, eachDay, fromDateKey, toDateKey, weekdayOf } from '@/lib/date';

describe('toDateKey', () => {
  it('gece yarısı sınırlarında yerel günü verir', () => {
    expect(toDateKey(new Date(2026, 4, 9, 0, 0, 0))).toBe('2026-05-09');
    expect(toDateKey(new Date(2026, 4, 9, 0, 30))).toBe('2026-05-09');
    expect(toDateKey(new Date(2026, 4, 9, 23, 59, 59))).toBe('2026-05-09');
  });

  it('23:59 + 1 dakika ertesi günü verir', () => {
    const late = new Date(2026, 4, 9, 23, 59);
    expect(toDateKey(new Date(late.getTime() + 60_000))).toBe('2026-05-10');
  });

  it('tek haneli ay ve günleri sıfırla doldurur', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('fromDateKey', () => {
  it('anahtarın yerel gece yarısını verir', () => {
    const date = fromDateKey('2026-05-09');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 4, 9, 0,
    ]);
  });

  it('toDateKey ile gidiş-dönüş tutarlıdır', () => {
    for (const key of ['2026-01-01', '2026-03-08', '2026-03-29', '2026-11-01', '2028-02-29']) {
      expect(toDateKey(fromDateKey(key))).toBe(key);
    }
  });
});

describe('addDays', () => {
  it('ay sınırını aşar', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('yıl sınırını aşar', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('artık yılı bilir', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2028-02-29', 1)).toBe('2028-03-01');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('0 ve büyük değerlerle çalışır', () => {
    expect(addDays('2026-05-09', 0)).toBe('2026-05-09');
    expect(addDays('2026-01-01', 365)).toBe('2027-01-01');
  });

  it('DST geçiş günlerinde gün atlamaz ya da tekrarlamaz', () => {
    // ABD (2026-03-08, 2026-11-01), Avrupa (2026-03-29, 2026-10-25), Brezilya geçmişi (2018-11-04).
    for (const key of ['2026-03-08', '2026-03-29', '2026-10-25', '2026-11-01', '2018-11-04']) {
      expect(addDays(addDays(key, -1), 1)).toBe(key);
      expect(addDays(key, 1) > key).toBe(true);
      expect(toDateKey(fromDateKey(addDays(key, 1)))).toBe(addDays(key, 1));
    }
    expect(eachDay('2026-03-07', '2026-03-09')).toEqual(['2026-03-07', '2026-03-08', '2026-03-09']);
    expect(eachDay('2026-10-31', '2026-11-02')).toEqual(['2026-10-31', '2026-11-01', '2026-11-02']);
  });
});

describe('weekdayOf', () => {
  it('0 = Pazar olacak şekilde bilinen tarihleri çözer', () => {
    expect(weekdayOf('2026-05-10')).toBe(0); // Pazar
    expect(weekdayOf('2026-05-11')).toBe(1); // Pazartesi
    expect(weekdayOf('2026-05-16')).toBe(6); // Cumartesi
    expect(weekdayOf('2000-01-01')).toBe(6);
    expect(weekdayOf('2028-02-29')).toBe(2); // Salı
  });

  it('DST geçiş günlerinde doğrudur', () => {
    expect(weekdayOf('2026-03-08')).toBe(0);
    expect(weekdayOf('2026-11-01')).toBe(0);
  });
});

describe('eachDay', () => {
  it('uçlar dahil, eskiden yeniye listeler', () => {
    expect(eachDay('2026-02-27', '2026-03-02')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
  });

  it('tek gün aralığı tek eleman verir', () => {
    expect(eachDay('2026-05-09', '2026-05-09')).toEqual(['2026-05-09']);
  });

  it('from > to ise boştur', () => {
    expect(eachDay('2026-05-10', '2026-05-09')).toEqual([]);
  });
});
