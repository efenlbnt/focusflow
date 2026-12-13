import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Text, useTheme } from '@/ui';

export default function SettingsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { backgroundColor: colors.background, gap: spacing.lg }]}>
      <Text variant="title">{t('tabs.settings')}</Text>
      {__DEV__ ? (
        <Button title="UI Kit" variant="secondary" onPress={() => router.push('/ui-kit')} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
