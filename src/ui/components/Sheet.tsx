import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';
import { Text } from './Text';

export type SheetProps = {
  visible: boolean;
  /** Karartmaya dokununca ve Android geri tuşunda çağrılır. */
  onClose: () => void;
  title?: string;
  /** Karartmanın ekran okuyucu etiketi. */
  closeLabel?: string;
  children: ReactNode;
};

export function Sheet({
  visible,
  onClose,
  title,
  // TODO(adım 07): varsayılan i18n anahtarına taşınacak.
  closeLabel = 'Kapat',
  children,
}: SheetProps) {
  const { colors, spacing, radius, shadows } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
        />
        <Animated.View
          entering={SlideInDown}
          style={[
            shadows.lg,
            {
              gap: spacing.lg,
              paddingTop: spacing.xl,
              paddingHorizontal: spacing.xl,
              paddingBottom: insets.bottom + spacing.xl,
              backgroundColor: colors.surfaceElevated,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
            },
          ]}
        >
          {title ? (
            <Text variant="heading" accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
});
