import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconButton, Text, useTheme } from '@/ui';

import type { WeeklyFocus } from '../aggregate';
import { formatDateKey, formatDuration } from './format';
import { StatsSection } from './StatsSection';

const BAR_AREA_HEIGHT = 120;
// Sıfırdan büyük en küçük değer bile görünür kalsın.
const MIN_BAR_HEIGHT = 4;
const PAST_BAR_OPACITY = 0.5;

type WeeklyChartProps = {
  week: WeeklyFocus;
  todayKey: string;
  language: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

export function WeeklyChart({
  week,
  todayKey,
  language,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
}: WeeklyChartProps) {
  const { t } = useTranslation('stats');
  const { colors, spacing, radius } = useTheme();

  const dayFormat = { day: 'numeric', month: 'short' } as const;
  const range = t('weekly.range', {
    from: formatDateKey(language, week.fromKey, dayFormat),
    to: formatDateKey(language, week.toKey, dayFormat),
  });
  const total = formatDuration(t, week.totalMinutes);
  const max = Math.max(...week.days.map((day) => day.minutes));
  const peak = week.days.find((day) => day.minutes === max);

  const chartLabel =
    max > 0 && peak
      ? t('weekly.chartLabel', {
          range,
          total,
          day: formatDateKey(language, peak.date, { weekday: 'long' }),
        })
      : t('weekly.chartLabelEmpty', { range });

  return (
    <StatsSection title={t('weekly.title')}>
      <View style={styles.header}>
        <IconButton
          name="chevron-back"
          accessibilityLabel={t('weekly.previous')}
          onPress={onPrevious}
          disabled={!canGoPrevious}
        />
        <View style={styles.headerText}>
          <Text variant="label">{range}</Text>
          <Text variant="caption" color="textMuted">
            {t('weekly.total', { total })}
          </Text>
        </View>
        <IconButton
          name="chevron-forward"
          accessibilityLabel={t('weekly.next')}
          onPress={onNext}
          disabled={!canGoNext}
        />
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={chartLabel}
        style={[styles.bars, { gap: spacing.sm }]}
      >
        {week.days.map((day) => {
          const isToday = day.date === todayKey;
          const height =
            max > 0 && day.minutes > 0
              ? Math.max(MIN_BAR_HEIGHT, (day.minutes / max) * BAR_AREA_HEIGHT)
              : 0;
          return (
            <View key={day.date} style={[styles.column, { gap: spacing.xs }]}>
              <View style={styles.barArea}>
                <View
                  style={{
                    height,
                    borderRadius: radius.sm,
                    backgroundColor: colors.primary,
                    opacity: isToday ? 1 : PAST_BAR_OPACITY,
                  }}
                />
              </View>
              <Text
                variant="caption"
                color={isToday ? 'text' : 'textMuted'}
                style={isToday ? styles.todayLabel : undefined}
              >
                {formatDateKey(language, day.date, { weekday: 'short' })}
              </Text>
            </View>
          );
        })}
      </View>
    </StatsSection>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerText: { alignItems: 'center' },
  bars: { flexDirection: 'row', alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center' },
  barArea: { height: BAR_AREA_HEIGHT, width: '100%', justifyContent: 'flex-end' },
  todayLabel: { fontWeight: '700' },
});
