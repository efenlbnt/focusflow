import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Text, useTheme } from '@/ui';

export type SettingsSectionProps = {
  title: string;
  /** Kartın altındaki açıklama notu. */
  footer?: string;
  children: ReactNode;
};

/** Başlıklı kart bölümü; satırlar arasına ince ayraç koyar. */
export function SettingsSection({ title, footer, children }: SettingsSectionProps) {
  const { colors, spacing } = useTheme();
  const rows = Children.toArray(children);

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="label" color="textMuted" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Card style={{ paddingVertical: spacing.sm }}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? (
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
            ) : null}
            {row}
          </Fragment>
        ))}
      </Card>
      {footer ? (
        <Text variant="caption" color="textMuted">
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { textTransform: 'uppercase' },
  divider: { height: StyleSheet.hairlineWidth },
});
