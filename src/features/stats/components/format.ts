import type { TFunction } from 'i18next';

import { fromDateKey } from '@/lib/date';

/** Dakikayı "1 sa 25 dk" biçiminde yazar (çeviri anahtarlarıyla). */
export function formatDuration(t: TFunction<'stats'>, totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return t('duration.minutes', { minutes });
  if (minutes === 0) return t('duration.hours', { hours });
  return t('duration.hoursMinutes', { hours, minutes });
}

/** `YYYY-MM-DD` anahtarını verilen dilde biçimler (ör. gün adı, "12 Ara"). */
export function formatDateKey(
  language: string,
  key: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(language, options).format(fromDateKey(key));
}
