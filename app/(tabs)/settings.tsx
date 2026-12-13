import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Text, useTheme } from '@/ui';

export default function SettingsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();

  return (
    <View style={[styles.container, { backgroundColor: colors.background, gap: spacing.lg }]}>
      <Text variant="title">Ayarlar</Text>
      {__DEV__ ? (
        <Button title="UI Kit" variant="secondary" onPress={() => router.push('/ui-kit')} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
