import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';
import { Button } from './Button';
import { Text } from './Text';

export type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description?: string;
  action?: { title: string; onPress: () => void };
};

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.container, { gap: spacing.sm, padding: spacing.xl }]}>
      <Ionicons name={icon} size={spacing.xxxl} color={colors.textMuted} />
      <Text variant="heading" style={styles.centered}>
        {title}
      </Text>
      {description ? (
        <Text color="textMuted" style={styles.centered}>
          {description}
        </Text>
      ) : null}
      {action ? (
        <View style={{ marginTop: spacing.sm }}>
          <Button title={action.title} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
