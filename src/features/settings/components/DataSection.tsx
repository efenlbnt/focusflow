import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { db } from '@/db/client';
import { useHabitsStore } from '@/features/habits';
import { useTagsStore } from '@/features/tags';
import { useTimerStore } from '@/features/timer';
import { Button } from '@/ui';

import { exportData, importData, parseBackup, type BackupFile } from '../backup';
import { pickSettingsValues, useSettingsStore } from '../settingsStore';
import { readTextFile, shareBackupFile, writeBackupFile } from './backupFiles';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

export function DataSection() {
  const { t } = useTranslation('settings');
  const { t: tCommon } = useTranslation();
  const [busy, setBusy] = useState(false);

  const exportBackup = async () => {
    setBusy(true);
    try {
      const backup = await exportData(db, pickSettingsValues(useSettingsStore.getState()));
      const uri = await writeBackupFile(backup);
      await shareBackupFile(uri, t('data.exportTitle'));
    } catch {
      Alert.alert(t('data.exportError'));
    } finally {
      setBusy(false);
    }
  };

  const applyImport = async (backup: BackupFile) => {
    setBusy(true);
    try {
      // Çalışan faz eski etiket/oturum kimliğine yazmasın diye veri değişmeden önce sıfırlanır.
      useTimerStore.getState().reset();
      const settings = await importData(db, backup);
      useSettingsStore.getState().applyValues(settings);
      await Promise.all([useTagsStore.getState().load(db), useHabitsStore.getState().load(db)]);
      // Seçili etiket yeni listede yoksa temizlenir (aksi halde FK hatası).
      const { selectedTagId, selectTag } = useTimerStore.getState();
      if (selectedTagId !== null && !backup.tags.some((tag) => tag.id === selectedTagId)) {
        selectTag(null);
      }
      Alert.alert(t('data.importSuccess'));
    } catch {
      Alert.alert(t('data.importErrorTitle'), t('data.importFailed'));
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async () => {
    setBusy(true);
    let backup: BackupFile;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'application/octet-stream'],
        copyToCacheDirectory: true,
      });
      const asset = picked.canceled ? undefined : picked.assets[0];
      if (!asset) return;
      const parsed = parseBackup(await readTextFile(asset.uri));
      if (!parsed.ok) {
        Alert.alert(t('data.importErrorTitle'), t(`data.parseError.${parsed.error}`));
        return;
      }
      backup = parsed.data;
    } catch {
      Alert.alert(t('data.importErrorTitle'), t('data.importFailed'));
      return;
    } finally {
      setBusy(false);
    }
    const { status } = useTimerStore.getState().state;
    const timerActive = status === 'running' || status === 'paused';
    const message = timerActive
      ? `${t('data.importConfirmMessage')}\n\n${t('data.importTimerWarning')}`
      : t('data.importConfirmMessage');
    Alert.alert(t('data.importConfirmTitle'), message, [
      { text: tCommon('common.cancel'), style: 'cancel' },
      {
        text: t('data.importConfirm'),
        style: 'destructive',
        onPress: () => void applyImport(backup),
      },
    ]);
  };

  return (
    <SettingsSection title={t('data.title')}>
      <SettingsRow
        title={t('data.export')}
        description={t('data.exportHint')}
        control={
          <Button
            title={t('data.exportAction')}
            variant="secondary"
            disabled={busy}
            onPress={() => void exportBackup()}
          />
        }
      />
      <SettingsRow
        title={t('data.import')}
        description={t('data.importHint')}
        control={
          <Button
            title={t('data.importAction')}
            variant="secondary"
            disabled={busy}
            onPress={() => void importBackup()}
          />
        }
      />
    </SettingsSection>
  );
}
