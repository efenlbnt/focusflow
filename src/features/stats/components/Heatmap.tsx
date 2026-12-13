import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { weekdayOf } from '@/lib/date';
import { Text, useTheme } from '@/ui';

import type { HeatmapDay, HeatmapLevel, WeekStartsOn } from '../aggregate';
import { formatDateKey, formatDuration } from './format';
import { StatsSection } from './StatsSection';

const CELL = 12;
const GAP = 3;
const STEP = CELL + GAP;
const ROWS = 7;
const LABEL_HEIGHT = 16;
// Seviye 1–4 için `primary` opaklığı; seviye 0 `border` rengidir.
const LEVEL_OPACITY: Record<HeatmapLevel, number> = { 0: 1, 1: 0.3, 2: 0.55, 3: 0.8, 4: 1 };
const LEVELS: HeatmapLevel[] = [0, 1, 2, 3, 4];
// Ay etiketleri üst üste binmesin diye iki etiket arası en az bu kadar sütun.
const MIN_LABEL_COLUMNS = 3;

type HeatmapProps = {
  days: HeatmapDay[];
  weekStartsOn: WeekStartsOn;
  language: string;
};

export function Heatmap({ days, weekStartsOn, language }: HeatmapProps) {
  const { t } = useTranslation('stats');
  const { colors, spacing } = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);

  // İlk sütun haftanın ilk gününden başlar; ilk günün satırı `leading` kadar aşağıdadır.
  const leading = (weekdayOf(days[0].date) - weekStartsOn + ROWS) % ROWS;
  const columns = Math.ceil((leading + days.length) / ROWS);
  const width = columns * STEP - GAP;
  const height = ROWS * STEP - GAP;

  const levelFill = (level: HeatmapLevel) => ({
    fill: level === 0 ? colors.border : colors.primary,
    fillOpacity: LEVEL_OPACITY[level],
  });

  const monthLabels: { column: number; text: string }[] = [];
  days.forEach((day, index) => {
    if (!day.date.endsWith('-01')) return;
    const column = Math.floor((leading + index) / ROWS);
    const last = monthLabels[monthLabels.length - 1];
    if (last && column - last.column < MIN_LABEL_COLUMNS) return;
    monthLabels.push({ column, text: formatDateKey(language, day.date, { month: 'short' }) });
  });

  const activeDays = days.filter((day) => day.minutes > 0).length;
  const totalMinutes = days.reduce((sum, day) => sum + day.minutes, 0);

  return (
    <StatsSection title={t('heatmap.title')}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('heatmap.label', {
          days: activeDays,
          total: formatDuration(t, totalMinutes),
        })}
        testID="heatmap"
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          <View style={{ gap: spacing.xs }}>
            <View style={{ width, height: LABEL_HEIGHT }}>
              {monthLabels.map((label) => (
                <Text
                  key={label.column}
                  variant="caption"
                  color="textMuted"
                  style={[styles.monthLabel, { left: label.column * STEP }]}
                >
                  {label.text}
                </Text>
              ))}
            </View>
            <Svg width={width} height={height}>
              {days.map((day, index) => {
                const position = leading + index;
                return (
                  <Rect
                    key={day.date}
                    x={Math.floor(position / ROWS) * STEP}
                    y={(position % ROWS) * STEP}
                    width={CELL}
                    height={CELL}
                    rx={2}
                    {...levelFill(day.level)}
                  />
                );
              })}
            </Svg>
          </View>
        </ScrollView>
      </View>
      <View style={[styles.legend, { gap: spacing.xs }]}>
        <Text variant="caption" color="textMuted">
          {t('heatmap.less')}
        </Text>
        <Svg width={LEVELS.length * STEP - GAP} height={CELL}>
          {LEVELS.map((level) => (
            <Rect
              key={level}
              x={level * STEP}
              y={0}
              width={CELL}
              height={CELL}
              rx={2}
              {...levelFill(level)}
            />
          ))}
        </Svg>
        <Text variant="caption" color="textMuted">
          {t('heatmap.more')}
        </Text>
      </View>
    </StatsSection>
  );
}

const styles = StyleSheet.create({
  monthLabel: { position: 'absolute', top: 0 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
});
