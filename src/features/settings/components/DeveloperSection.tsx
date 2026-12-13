import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { db } from '@/db/client';
import { useHabitsStore } from '@/features/habits';
import { clearAllData, seedDemoData } from '@/features/stats/demoData';
import { useTagsStore } from '@/features/tags';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { Button } from '@/ui';

import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

/** Yalnızca `__DEV__` derlemelerinde gösterilir. */
export function DeveloperSection() {
  const router = useRouter();
  const { t } = useTranslation();
  const { t: tSettings } = useTranslation('settings');
  const [busy, setBusy] = useState(false);

  // Geliştirici butonları: onay alır, işlemi yapar, store'ları DB'den yeniden okutur.
  const confirmDevAction = (action: 'seed' | 'clear') => {
    const run = async () => {
      setBusy(true);
      try {
        if (action === 'seed') await seedDemoData(db, Date.now());
        else await clearAllData(db);
        await Promise.all([useTagsStore.getState().load(db), useHabitsStore.getState().load(db)]);
      } catch {
        Alert.alert(tSettings('dev.error'));
      } finally {
        setBusy(false);
      }
    };
    Alert.alert(tSettings(`dev.${action}ConfirmTitle`), tSettings(`dev.${action}ConfirmMessage`), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: tSettings('dev.confirm'),
        style: action === 'clear' ? 'destructive' : 'default',
        onPress: () => void run(),
      },
    ]);
  };

  return (
    <SettingsSection title={tSettings('dev.title')}>
      <SettingsRow
        title="UI Kit"
        control={
          <Button title="UI Kit" variant="secondary" onPress={() => router.push('/ui-kit')} />
        }
      />
      <SettingsRow
        title={tSettings('dev.seed')}
        control={
          <Button
            title={tSettings('dev.seedAction')}
            variant="secondary"
            disabled={busy}
            onPress={() => confirmDevAction('seed')}
          />
        }
      />
      <SettingsRow
        title={tSettings('dev.clear')}
        control={
          <Button
            title={tSettings('dev.clearAction')}
            variant="secondary"
            disabled={busy}
            onPress={() => confirmDevAction('clear')}
          />
        }
      />
      <SettingsRow
        title={tSettings('dev.onboarding')}
        control={
          <Button
            title={tSettings('dev.onboardingAction')}
            variant="secondary"
            onPress={() => useSettingsStore.getState().setOnboardingCompleted(false)}
          />
        }
      />
    </SettingsSection>
  );
}
