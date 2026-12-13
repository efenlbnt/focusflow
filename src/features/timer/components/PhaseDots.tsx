import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/ui';

export type PhaseDotsProps = {
  /** Tamamlanan odak fazı sayısı (toplam). */
  completedFocusCount: number;
  /** Kaç odakta bir uzun mola verildiği; nokta sayısı. */
  longBreakInterval: number;
  /** Uzun mola sırasında döngü tamamlanmış sayılır; tüm noktalar dolu görünür. */
  isLongBreak?: boolean;
};

/** Uzun molaya kadarki döngüde tamamlanan odakları gösterir (●●○○). */
export function PhaseDots({
  completedFocusCount,
  longBreakInterval,
  isLongBreak = false,
}: PhaseDotsProps) {
  const { t } = useTranslation('timer');
  const { colors, spacing, radius } = useTheme();
  const completed = isLongBreak ? longBreakInterval : completedFocusCount % longBreakInterval;

  return (
    <View
      testID="phase-dots"
      accessible
      accessibilityLabel={t('cycleLabel', { completed, total: longBreakInterval })}
      style={[styles.row, { gap: spacing.sm }]}
    >
      {Array.from({ length: longBreakInterval }, (_, index) => (
        <View
          key={index}
          style={{
            width: spacing.sm,
            height: spacing.sm,
            borderRadius: radius.full,
            backgroundColor: index < completed ? colors.phaseFocus : colors.border,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
