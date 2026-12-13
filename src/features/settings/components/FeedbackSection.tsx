import { useTranslation } from 'react-i18next';

import { Switch } from '@/ui';

import { useSettingsStore } from '../settingsStore';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

export function FeedbackSection() {
  const { t } = useTranslation('settings');
  const { soundEnabled, hapticsEnabled, setSoundEnabled, setHapticsEnabled } = useSettingsStore();

  return (
    <SettingsSection title={t('feedback.title')}>
      <SettingsRow
        title={t('feedback.sound')}
        control={
          <Switch
            value={soundEnabled}
            onValueChange={setSoundEnabled}
            label={t('feedback.sound')}
          />
        }
      />
      <SettingsRow
        title={t('feedback.haptics')}
        control={
          <Switch
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            label={t('feedback.haptics')}
          />
        }
      />
    </SettingsSection>
  );
}
