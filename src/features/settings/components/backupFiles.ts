import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { toDateKey } from '@/lib/date';

import type { BackupFile } from '../backup';

/** Yedeği önbellek dizinine `focusflow-backup-YYYY-MM-DD.json` olarak yazar ve dosya URI'sini döndürür. */
export async function writeBackupFile(backup: BackupFile): Promise<string> {
  const name = `focusflow-backup-${toDateKey(new Date(backup.exportedAt))}.json`;
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(JSON.stringify(backup));
  return file.uri;
}

export function shareBackupFile(uri: string, dialogTitle: string): Promise<void> {
  return Sharing.shareAsync(uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle,
  });
}

export function readTextFile(uri: string): Promise<string> {
  return new File(uri).text();
}
