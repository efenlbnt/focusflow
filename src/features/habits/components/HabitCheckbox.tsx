import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ConfettiBurst, useTheme } from '@/ui';
import { DISABLED_OPACITY, PRESSED_OPACITY } from '@/ui/components/constants';

export type HabitCheckboxProps = {
  checked: boolean;
  /** Hedef dışı günde işaretleme kapalıdır. */
  disabled: boolean;
  color: string;
  accessibilityLabel: string;
  /** İşareti tersine çevirir; işlem sonunda işaretliyse `true` döner. */
  onToggle: () => Promise<boolean>;
};

const BORDER_WIDTH = 2;
const FILL_DURATION_MS = 150;
const PULSE_SCALE = 1.15;
const PULSE_DURATION_MS = 90;

/** Büyük onay kutusu: işaretlenince dolgu ve kısa ölçek animasyonu (UI thread) + dokunsal geri bildirim. */
export function HabitCheckbox({
  checked,
  disabled,
  color,
  accessibilityLabel,
  onToggle,
}: HabitCheckboxProps) {
  const { colors, spacing, radius } = useTheme();
  const [pending, setPending] = useState(false);
  const [burst, setBurst] = useState(0);
  const reduceMotion = useReducedMotion();
  const fill = useSharedValue(checked ? 1 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    fill.value = withTiming(checked ? 1 : 0, { duration: FILL_DURATION_MS });
  }, [checked, fill]);

  const fillStyle = useAnimatedStyle(() => ({
    opacity: fill.value,
    transform: [{ scale: 0.6 + 0.4 * fill.value }],
  }));
  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const press = () => {
    // Çift dokunmaya karşı istek sürerken yok sayılır.
    if (pending) return;
    setPending(true);
    onToggle()
      .then((done) => {
        if (done) {
          if (!reduceMotion) setBurst((count) => count + 1);
          scale.value = withSequence(
            withTiming(PULSE_SCALE, { duration: PULSE_DURATION_MS }),
            withSpring(1),
          );
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        } else {
          Haptics.selectionAsync().catch(() => {});
        }
      })
      .catch(console.warn)
      .finally(() => setPending(false));
  };

  const size = spacing.xxxl;

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked, disabled: disabled || pending }}
      disabled={disabled || pending}
      onPress={press}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, opacity: pressed ? PRESSED_OPACITY : 1 },
      ]}
    >
      <Animated.View
        style={[
          styles.box,
          {
            width: size - spacing.sm,
            height: size - spacing.sm,
            borderRadius: radius.md,
            borderColor: color,
            borderWidth: BORDER_WIDTH,
            opacity: disabled ? DISABLED_OPACITY : 1,
          },
          boxStyle,
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.box,
            { backgroundColor: color, borderRadius: radius.md - BORDER_WIDTH },
            fillStyle,
          ]}
        >
          <Ionicons name="checkmark" size={spacing.xl} color={colors.onPrimary} />
        </Animated.View>
      </Animated.View>
      <ConfettiBurst trigger={burst} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  box: { alignItems: 'center', justifyContent: 'center' },
});
