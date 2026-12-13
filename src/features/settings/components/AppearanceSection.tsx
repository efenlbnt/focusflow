import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Chip, useTheme, type ThemePreference } from '@/ui';

import { useSettingsStore, type LanguagePreference } from '../settingsStore';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const LANGUAGES: readonly LanguagePreference[] = ['system', 'tr', 'en'];

export function AppearanceSection() {
  const { t } = useTranslation('settings');
  const { spacing } = useTheme();
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  return (
    <SettingsSection title={t('appearance.title')}>
      <SettingsRow title={t('appearance.theme')}>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
        >
          {THEMES.map((value) => (
            <Chip
              key={value}
              label={t(`appearance.themes.${value}`)}
              selected={theme === value}
              accessibilityRole="radio"
              onPress={() => setTheme(value)}
            />
          ))}
        </View>
      </SettingsRow>
      <SettingsRow title={t('appearance.language')}>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
        >
          {LANGUAGES.map((value) => (
            <Chip
              key={value}
              label={t(`appearance.languages.${value}`)}
              selected={language === value}
              accessibilityRole="radio"
              onPress={() => setLanguage(value)}
            />
          ))}
        </View>
      </SettingsRow>
    </SettingsSection>
  );
}
