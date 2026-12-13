import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MIN_TOUCH_TARGET, PRESSED_OPACITY } from '@/ui/components/constants';
import { Text, useTheme } from '@/ui';

export type SettingsRowProps = {
  title: string;
  description?: string;
  /** Satırın sağındaki kontrol (Switch, Stepper, değer metni…). */
  control?: ReactNode;
  /** Başlığın altında tam genişlikte gösterilen içerik (ör. segment chip'leri). */
  children?: ReactNode;
  /** Verilirse tüm satır dokunulabilir (buton) olur. */
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function SettingsRow({
  title,
  description,
  control,
  children,
  onPress,
  accessibilityLabel,
}: SettingsRowProps) {
  const { spacing } = useTheme();

  const content = (
    <View style={{ gap: spacing.sm }}>
      <View style={[styles.header, { gap: spacing.md }]}>
        <View style={styles.texts}>
          <Text>{title}</Text>
          {description ? (
            <Text variant="caption" color="textMuted">
              {description}
            </Text>
          ) : null}
        </View>
        {control}
      </View>
      {children}
    </View>
  );

  const padding = { paddingVertical: spacing.sm, minHeight: MIN_TOUCH_TARGET };

  if (!onPress) {
    return <View style={[styles.row, padding]}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, padding, pressed && { opacity: PRESSED_OPACITY }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  texts: { flex: 1 },
});
