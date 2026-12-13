import { StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '../theme';
import { MIN_TOUCH_TARGET } from './constants';
import { Text } from './Text';

export type TextFieldProps = {
  /** Alanın üstünde görünür; ekran okuyucu etiketi olarak da kullanılır. */
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  /** Verilirse alan hata renginde çerçevelenir ve mesaj altında gösterilir. */
  error?: string;
  maxLength?: number;
  placeholder?: string;
};

const BORDER_WIDTH = 1.5;

export function TextField({
  label,
  value,
  onChangeText,
  error,
  maxLength,
  placeholder,
}: TextFieldProps) {
  const { colors, spacing, radius, typography } = useTheme();

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="label" color="textMuted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        style={[
          styles.input,
          {
            fontSize: typography.body.fontSize,
            fontWeight: typography.body.fontWeight,
            color: colors.text,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
          },
        ]}
      />
      {error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: MIN_TOUCH_TARGET, borderWidth: BORDER_WIDTH },
});
