import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { Sheet, Stepper, Switch, Text } from '@/ui';

import { enableReminder } from '../reminder';
import { useSettingsStore } from '../settingsStore';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

const MINUTE_STEP = 5;
const pad = (n: number) => String(n).padStart(2, '0');

export function ReminderSection() {
  const { t } = useTranslation('settings');
  const { t: tCommon } = useTranslation();
  const reminderEnabled = useSettingsStore((s) => s.reminderEnabled);
  const reminderTime = useSettingsStore((s) => s.reminderTime);
  const setReminderEnabled = useSettingsStore((s) => s.setReminderEnabled);
  const setReminderTime = useSettingsStore((s) => s.setReminderTime);
  const [pickerOpen, setPickerOpen] = useState(false);
  const timeText = `${pad(reminderTime.hour)}:${pad(reminderTime.minute)}`;

  const toggle = async (next: boolean) => {
    if (!next) {
      setReminderEnabled(false);
      return;
    }
    try {
      if (!(await enableReminder())) {
        Alert.alert(t('reminder.permissionTitle'), t('reminder.permissionMessage'));
      }
    } catch {
      Alert.alert(t('error'));
    }
  };

  return (
    <SettingsSection title={t('reminder.title')}>
      <SettingsRow
        title={t('reminder.enable')}
        description={t('reminder.enableHint')}
        control={
          <Switch
            value={reminderEnabled}
            onValueChange={(next) => void toggle(next)}
            label={t('reminder.enable')}
          />
        }
      />
      <SettingsRow
        title={t('reminder.time')}
        accessibilityLabel={`${t('reminder.time')}, ${timeText}`}
        onPress={() => setPickerOpen(true)}
        control={<Text color="textMuted">{timeText}</Text>}
      />
      <Sheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={t('reminder.time')}
        closeLabel={tCommon('common.close')}
      >
        <SettingsRow
          title={t('reminder.hour')}
          control={
            <Stepper
              value={reminderTime.hour}
              onChange={(hour) => setReminderTime({ ...reminderTime, hour })}
              min={0}
              max={23}
              valueText={pad(reminderTime.hour)}
              label={t('reminder.hour')}
              decrementLabel={t('reminder.hourDecrease')}
              incrementLabel={t('reminder.hourIncrease')}
            />
          }
        />
        <SettingsRow
          title={t('reminder.minute')}
          control={
            <Stepper
              value={reminderTime.minute}
              onChange={(minute) => setReminderTime({ ...reminderTime, minute })}
              min={0}
              max={60 - MINUTE_STEP}
              step={MINUTE_STEP}
              valueText={pad(reminderTime.minute)}
              label={t('reminder.minute')}
              decrementLabel={t('reminder.minuteDecrease')}
              incrementLabel={t('reminder.minuteIncrease')}
            />
          }
        />
      </Sheet>
    </SettingsSection>
  );
}
