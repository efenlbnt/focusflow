import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme, type ColorToken } from '../theme';
import { DISABLED_OPACITY, MIN_TOUCH_TARGET, PRESSED_OPACITY } from './constants';

export type IconButtonProps = {
  name: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  accessibilityLabel: string;
  /** İkon boyutu; dokunma alanı her zaman en az 44pt'tir. */
  size?: number;
  color?: ColorToken;
  disabled?: boolean;
};

export function IconButton({
  name,
  onPress,
  accessibilityLabel,
  size = 24,
  color = 'text',
  disabled = false,
}: IconButtonProps) {
  const { colors, radius } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          borderRadius: radius.full,
          opacity: disabled ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1,
        },
      ]}
    >
      <Ionicons name={name} size={size} color={colors[color]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
