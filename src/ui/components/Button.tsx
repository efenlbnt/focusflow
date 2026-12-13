import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme, type ColorToken } from '../theme';
import { DISABLED_OPACITY, MIN_TOUCH_TARGET, PRESSED_OPACITY } from './constants';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** Basınca hafif dokunsal geri bildirim verir. */
  haptic?: boolean;
  /** Verilmezse title kullanılır. */
  accessibilityLabel?: string;
};

const ICON_SIZE = 20;

const contentColor: Record<ButtonVariant, ColorToken> = {
  primary: 'onPrimary',
  secondary: 'text',
  ghost: 'primary',
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  icon,
  haptic = true,
  accessibilityLabel,
}: ButtonProps) {
  const { colors, spacing, radius } = useTheme();
  const color = contentColor[variant];

  const handlePress = () => {
    if (haptic) {
      // Dokunsal geri bildirim en iyi çabayla verilir; desteklenmeyen cihazda sessizce atlanır.
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        {
          gap: spacing.sm,
          paddingHorizontal: spacing.xl,
          paddingVertical: spacing.md,
          borderRadius: radius.md,
          backgroundColor:
            variant === 'primary'
              ? colors.primary
              : variant === 'secondary'
                ? colors.surface
                : undefined,
          borderColor: variant === 'secondary' ? colors.border : undefined,
          borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth : 0,
          opacity: disabled ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1,
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={ICON_SIZE} color={colors[color]} /> : null}
      <Text variant="label" color={color}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
