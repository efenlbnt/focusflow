import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Text, useTheme } from '@/ui';

import type { TagFocus } from '../aggregate';
import { formatDuration } from './format';
import { StatsSection } from './StatsSection';

const SIZE = 144;
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const DOT_SIZE = 12;

export function TagDonut({ rows }: { rows: TagFocus[] }) {
  const { t } = useTranslation('stats');
  const { colors, spacing, radius } = useTheme();

  const total = rows.reduce((sum, row) => sum + row.minutes, 0);
  const totalText = formatDuration(t, total);
  const colorOf = (row: TagFocus) => row.color ?? colors.textMuted;

  const arcs = rows.map((row, index) => ({
    row,
    length: (row.minutes / total) * CIRCUMFERENCE,
    offset:
      (rows.slice(0, index).reduce((sum, previous) => sum + previous.minutes, 0) / total) *
      CIRCUMFERENCE,
  }));

  return (
    <StatsSection title={t('tags.title')} subtitle={t('tags.subtitle')}>
      {total === 0 ? (
        <Text color="textMuted">{t('tags.empty')}</Text>
      ) : (
        <View style={[styles.row, { gap: spacing.lg }]}>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('tags.chartLabel', { total: totalText })}
            style={styles.chart}
          >
            <Svg width={SIZE} height={SIZE}>
              {arcs.map(({ row, length, offset: start }) => (
                <Circle
                  key={row.tagId ?? 'untagged'}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={colorOf(row)}
                  strokeWidth={STROKE}
                  strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                  strokeDashoffset={-start}
                  rotation={-90}
                  origin={`${SIZE / 2}, ${SIZE / 2}`}
                />
              ))}
            </Svg>
            <View style={styles.center} pointerEvents="none">
              <Text variant="label">{totalText}</Text>
            </View>
          </View>
          <View style={[styles.legend, { gap: spacing.sm }]}>
            {rows.map((row) => {
              const name = row.name ?? t('tags.untagged');
              const duration = formatDuration(t, row.minutes);
              const percent = Math.round((row.minutes / total) * 100);
              return (
                <View
                  key={row.tagId ?? 'untagged'}
                  accessible
                  accessibilityLabel={t('tags.legendLabel', { name, duration, percent })}
                  style={[styles.row, { gap: spacing.sm }]}
                >
                  <View
                    style={{
                      width: DOT_SIZE,
                      height: DOT_SIZE,
                      borderRadius: radius.full,
                      backgroundColor: colorOf(row),
                    }}
                  />
                  <View style={styles.legendText}>
                    <Text variant="label" numberOfLines={1}>
                      {name}
                    </Text>
                    <Text variant="caption" color="textMuted">
                      {duration} · {t('tags.percent', { percent })}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </StatsSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  chart: { width: SIZE, height: SIZE },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  legend: { flex: 1 },
  legendText: { flex: 1 },
});
