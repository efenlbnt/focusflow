import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/ui';

import type { HabitDay } from '../streak';

export type WeekDotsProps = {
  days: HabitDay[];
  color: string;
};

const RING_WIDTH = 1.5;

/** Son günlerin mini noktaları: dolu = yapıldı, halka = yapılmadı, küçük soluk nokta = hedef dışı. */
export function WeekDots({ days, color }: WeekDotsProps) {
  const { colors, spacing, radius } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.row, { gap: spacing.xs }]}
    >
      {days.map((day) => {
        const size = day.isTarget ? spacing.md : spacing.sm;
        return (
          <View key={day.date} style={{ width: spacing.md, alignItems: 'center' }}>
            <View
              style={{
                width: size,
                height: size,
                borderRadius: radius.full,
                backgroundColor: !day.isTarget ? colors.border : day.done ? color : 'transparent',
                borderWidth: day.isTarget && !day.done ? RING_WIDTH : 0,
                borderColor: color,
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
