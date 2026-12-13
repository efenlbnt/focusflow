import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';

import { radius, spacing, useTheme } from '@/ui';

const DOT_ANIMATION_MS = 200;

function Dot({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const duration = reduceMotion ? 0 : DOT_ANIMATION_MS;

  // Aktif nokta genişler (UI thread).
  const style = useAnimatedStyle(() => ({
    width: withTiming(active ? spacing.xl : spacing.sm, { duration }),
    backgroundColor: active ? colors.primary : colors.border,
  }));

  return <Animated.View style={[styles.dot, style]} />;
}

export function PageDots({ current, total }: { current: number; total: number }) {
  const { t } = useTranslation('onboarding');

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('indicator', { current: current + 1, total })}
      accessibilityValue={{ min: 1, max: total, now: current + 1 }}
      style={styles.row}
    >
      {Array.from({ length: total }, (_, index) => (
        <Dot key={index} active={index === current} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  dot: { height: spacing.sm, borderRadius: radius.full },
});
