import { StyleSheet, View } from 'react-native';

import { Text, useTheme } from '@/ui';

export default function HabitsScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text variant="title">Alışkanlıklar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
