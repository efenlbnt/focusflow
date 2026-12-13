import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';
import { PRESSED_OPACITY } from './constants';
import { Text } from './Text';

export type ChipProps = {
  label: string;
  onPress: () => void;
  selected?: boolean;
  /** Nokta ve seçili kenarlık rengi (ör. veritabanından gelen etiket rengi). */
  color?: string;
  /** Varsayılan 'button'; radiogroup içinde 'radio' verilir (seçili durum `checked` olarak bildirilir). */
  accessibilityRole?: 'button' | 'radio';
};

const BORDER_WIDTH = 1.5;

export function Chip({
  label,
  onPress,
  selected = false,
  color,
  accessibilityRole = 'button',
}: ChipProps) {
  const { colors, spacing, radius } = useTheme();

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityRole === 'radio' ? { checked: selected } : { selected }}
      // Görsel yükseklik 36pt; hitSlop ile dokunma alanı 44pt'ye tamamlanır.
      hitSlop={{ top: spacing.xs, bottom: spacing.xs }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm - BORDER_WIDTH,
          borderRadius: radius.full,
          backgroundColor: selected ? colors.surfaceElevated : colors.surface,
          borderColor: selected ? (color ?? colors.primary) : colors.border,
          opacity: pressed ? PRESSED_OPACITY : 1,
        },
      ]}
    >
      {color ? (
        <View
          style={{
            width: spacing.sm,
            height: spacing.sm,
            borderRadius: radius.full,
            backgroundColor: color,
          }}
        />
      ) : null}
      <Text variant="label" color={selected ? 'text' : 'textMuted'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: BORDER_WIDTH,
  },
});
