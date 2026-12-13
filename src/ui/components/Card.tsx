import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';
import { PRESSED_OPACITY } from './constants';

export type CardProps = {
  children: ReactNode;
  /** Verilirse kart dokunulabilir (buton) olur. */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, onPress, style }: CardProps) {
  const { colors, spacing, radius, shadows } = useTheme();

  const cardStyle = [
    {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
    },
    shadows.sm,
    style,
  ];

  if (!onPress) {
    return <View style={cardStyle}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [cardStyle, pressed && { opacity: PRESSED_OPACITY }]}
    >
      {children}
    </Pressable>
  );
}
