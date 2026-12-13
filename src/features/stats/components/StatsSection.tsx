import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, Text, useTheme } from '@/ui';

type StatsSectionProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function StatsSection({ title, subtitle, children }: StatsSectionProps) {
  const { spacing } = useTheme();

  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </Card>
  );
}
