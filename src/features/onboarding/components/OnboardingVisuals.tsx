import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { ProgressRing, radius, spacing, useTheme } from '@/ui';

const RING_PROGRESS = 0.65;
const RING_ICON_SIZE = 64;
const CHECK_ICON_SIZE = 20;
const WEEK = [true, true, true, true, true, true, false];
const BAR_FRACTIONS = [0.4, 0.65, 0.5, 0.9, 0.7, 0.35, 0.8];
const BARS_HEIGHT = spacing.xxxl * 3;

/** Üç görsel de dekoratiftir: ekran okuyucudan gizlenir, metin sayfanın başlığında/gövdesindedir. */
const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

export function FocusVisual({ size }: { size: number }) {
  const { colors } = useTheme();
  return (
    <View {...hidden}>
      <ProgressRing progress={RING_PROGRESS} size={size} strokeWidth={spacing.lg}>
        <Ionicons name="timer-outline" size={RING_ICON_SIZE} color={colors.primary} />
      </ProgressRing>
    </View>
  );
}

export function HabitsVisual() {
  const { colors } = useTheme();
  return (
    <View style={styles.week} {...hidden}>
      {WEEK.map((done, index) => (
        <View
          key={index}
          style={[
            styles.day,
            done
              ? { backgroundColor: colors.success }
              : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
          ]}
        >
          {done ? (
            <Ionicons name="checkmark" size={CHECK_ICON_SIZE} color={colors.onPrimary} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function StatsVisual() {
  const { colors } = useTheme();
  return (
    <View style={styles.bars} {...hidden}>
      {BAR_FRACTIONS.map((fraction, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            { height: `${fraction * 100}%`, backgroundColor: colors.primary },
            index === 3 && { backgroundColor: colors.phaseFocus },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  day: {
    flex: 1,
    maxWidth: spacing.xxxl,
    aspectRatio: 1,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    height: BARS_HEIGHT,
    alignSelf: 'stretch',
  },
  bar: { flex: 1, borderRadius: radius.sm },
});
