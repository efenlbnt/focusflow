import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text, useTheme } from '@/ui';

import type { HabitCompletion } from '../aggregate';
import { StatsSection } from './StatsSection';

const BAR_HEIGHT = 8;

export function HabitCompletionList({ items }: { items: HabitCompletion[] }) {
  const { t } = useTranslation('stats');
  const { colors, spacing, radius } = useTheme();

  return (
    <StatsSection title={t('habits.title')} subtitle={t('habits.subtitle')}>
      {items.length === 0 ? (
        <Text color="textMuted">{t('habits.empty')}</Text>
      ) : (
        items.map((item) => {
          const percent = Math.round(item.rate * 100);
          return (
            <View
              key={item.habitId}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={t('habits.itemLabel', { name: item.name, percent })}
              accessibilityValue={{ min: 0, max: 100, now: percent }}
              style={{ gap: spacing.xs }}
            >
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Text>{item.icon}</Text>
                <Text variant="label" numberOfLines={1} style={styles.name}>
                  {item.name}
                </Text>
                <Text variant="label" color="textMuted">
                  {t('habits.percent', { percent })}
                </Text>
              </View>
              <View
                style={{
                  height: BAR_HEIGHT,
                  borderRadius: radius.full,
                  backgroundColor: colors.border,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${percent}%`,
                    height: BAR_HEIGHT,
                    borderRadius: radius.full,
                    backgroundColor: item.color,
                  }}
                />
              </View>
            </View>
          );
        })
      )}
    </StatsSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1 },
});
