import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';
import { DISABLED_OPACITY, MIN_TOUCH_TARGET, PRESSED_OPACITY } from './constants';
import { Text } from './Text';

export type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Ekranda gösterilen değer metni (ör. "25 dk"); verilmezse sayı gösterilir. */
  valueText?: string;
  /** Değerin ekran okuyucu etiketi (ör. "Odak süresi"). */
  label: string;
  decrementLabel: string;
  incrementLabel: string;
};

const ICON_SIZE = 20;

export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  valueText,
  label,
  decrementLabel,
  incrementLabel,
}: StepperProps) {
  const { colors, spacing, radius } = useTheme();
  const text = valueText ?? String(value);

  const renderButton = (kind: 'dec' | 'inc') => {
    const disabled = kind === 'dec' ? value <= min : value >= max;
    const next = kind === 'dec' ? Math.max(min, value - step) : Math.min(max, value + step);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={kind === 'dec' ? decrementLabel : incrementLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onChange(next)}
        style={({ pressed }) => [
          styles.button,
          {
            borderRadius: radius.full,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            opacity: disabled ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1,
          },
        ]}
      >
        <Ionicons name={kind === 'dec' ? 'remove' : 'add'} size={ICON_SIZE} color={colors.text} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      {renderButton('dec')}
      <View
        accessible
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text }}
        style={[styles.value, { minWidth: spacing.xxxl + spacing.lg }]}
      >
        <Text variant="label" style={styles.valueText}>
          {text}
        </Text>
      </View>
      {renderButton('inc')}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  button: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  value: { alignItems: 'center' },
  valueText: { textAlign: 'center' },
});
