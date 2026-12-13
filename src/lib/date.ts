// Gün bazlı tarih yardımcıları (saf). Tarih anahtarı `YYYY-MM-DD` biçimindedir ve cihazın YEREL
// saat dilimindeki takvim gününü gösterir.
//
// Anahtarlar üzerindeki aritmetik (gün ekleme, haftanın günü) saat diliminden bağımsız olsun diye
// UTC takvimiyle yapılır: UTC'de yaz saati yoktur, dolayısıyla DST geçişinde gün atlanmaz/tekrarlanmaz.
// Yerel saat yalnızca `Date` ↔ anahtar dönüşümünde (`toDateKey`, `fromDateKey`) kullanılır.

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

function formatKey(year: number, month: number, day: number): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** Anahtarı, UTC gece yarısına sabitlenmiş bir `Date`e çevirir (yalnızca takvim aritmetiği için). */
function toUtcDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Verilen anın cihazın yerel saat dilimindeki takvim günü. */
export function toDateKey(date: Date): string {
  return formatKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** Anahtarın gösterdiği günün yerel gece yarısı. */
export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Anahtara `n` takvim günü ekler (`n` negatif olabilir). */
export function addDays(key: string, n: number): string {
  const date = toUtcDate(key);
  date.setUTCDate(date.getUTCDate() + n);
  return formatKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** Haftanın günü: 0 (Pazar) – 6 (Cumartesi); şemadaki `targetDays` ile aynı. */
export function weekdayOf(key: string): number {
  return toUtcDate(key).getUTCDay();
}

/** `[fromKey, toKey]` aralığındaki günler (uçlar dahil, eskiden yeniye); `fromKey > toKey` ise boş. */
export function eachDay(fromKey: string, toKey: string): string[] {
  const days: string[] = [];
  for (let key = fromKey; key <= toKey; key = addDays(key, 1)) days.push(key);
  return days;
}
