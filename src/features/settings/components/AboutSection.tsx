import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import { Text } from '@/ui';

import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

const REPO_URL = 'https://github.com/efenlbnt/focusflow';

export function AboutSection() {
  const { t } = useTranslation('settings');
  const version = Constants.expoConfig?.version ?? '-';

  return (
    <SettingsSection title={t('about.title')}>
      <SettingsRow title={t('about.app')} control={<Text color="textMuted">FocusFlow</Text>} />
      <SettingsRow title={t('about.version')} control={<Text color="textMuted">{version}</Text>} />
      <SettingsRow
        title={t('about.source')}
        onPress={() => void Linking.openURL(REPO_URL).catch(() => {})}
      />
      <SettingsRow title={t('about.license')} control={<Text color="textMuted">MIT</Text>} />
    </SettingsSection>
  );
}
