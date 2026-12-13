import { ScrollView } from 'react-native';

import { useTheme } from '@/ui';

import { AboutSection } from './AboutSection';
import { AppearanceSection } from './AppearanceSection';
import { DataSection } from './DataSection';
import { DeveloperSection } from './DeveloperSection';
import { FeedbackSection } from './FeedbackSection';
import { ReminderSection } from './ReminderSection';
import { TimerSection } from './TimerSection';

export function SettingsScreen() {
  const { colors, spacing } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        gap: spacing.xl,
        padding: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <TimerSection />
      <FeedbackSection />
      <ReminderSection />
      <AppearanceSection />
      <DataSection />
      <AboutSection />
      {__DEV__ ? <DeveloperSection /> : null}
    </ScrollView>
  );
}
