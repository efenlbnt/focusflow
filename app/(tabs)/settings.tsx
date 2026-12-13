import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { db } from '@/db/client';
import { useHabitsStore } from '@/features/habits';
import { clearAllData, seedDemoData } from '@/features/stats/demoData';
import { useTagsStore } from '@/features/tags';
import { Button, Text, useTheme } from '@/ui';

export default function SettingsScreen() {
  const { colors, spacing } = useTheme();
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
    <View style={[styles.container, { backgroundColor: colors.background, gap: spacing.lg }]}>
      <Text variant="title">{t('tabs.settings')}</Text>
      {__DEV__ ? (
        <>
          <Button title="UI Kit" variant="secondary" onPress={() => router.push('/ui-kit')} />
          <Button
            title={tSettings('dev.seed')}
            variant="secondary"
            disabled={busy}
            onPress={() => confirmDevAction('seed')}
          />
          <Button
            title={tSettings('dev.clear')}
            variant="secondary"
            disabled={busy}
            onPress={() => confirmDevAction('clear')}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
