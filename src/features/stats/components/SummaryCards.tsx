import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card, Text, useTheme } from '@/ui';

import type { StatsSummary } from '../aggregate';
import { formatDuration } from './format';

type SummaryCardsProps = {
  summary: StatsSummary;
  bestStreak: number;
};

export function SummaryCards({ summary, bestStreak }: SummaryCardsProps) {
  const { t } = useTranslation('stats');
  const { spacing } = useTheme();

  const items = [
    { key: 'today', title: t('summary.today'), value: formatDuration(t, summary.todayMinutes) },
    { key: 'week', title: t('summary.week'), value: formatDuration(t, summary.weekMinutes) },
    {
      key: 'completed',
      title: t('summary.completed'),
      value: String(summary.completedFocusCount),
    },
    {
      key: 'streak',
      title: t('summary.streak'),
      value: t('summary.streakValue', { count: bestStreak }),
    },
  ];

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
      {items.map((item) => (
        <Card key={item.key} style={{ flexBasis: '47%', flexGrow: 1, gap: spacing.xs }}>
          <View
            accessible
            accessibilityLabel={t('summary.label', { title: item.title, value: item.value })}
            style={{ gap: spacing.xs }}
          >
            <Text variant="caption" color="textMuted">
              {item.title}
            </Text>
            <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit>
              {item.value}
            </Text>
          </View>
        </Card>
      ))}
    </View>
  );
}
