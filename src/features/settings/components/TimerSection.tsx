import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';

import { Stepper, Switch } from '@/ui';

import { SETTING_LIMITS, useSettingsStore } from '../settingsStore';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

type DurationKey = keyof typeof SETTING_LIMITS;

const ROWS = [
  { key: 'focusMinutes', i18n: 'focus', setter: 'setFocusMinutes', unit: 'minutes' },
  { key: 'shortBreakMinutes', i18n: 'shortBreak', setter: 'setShortBreakMinutes', unit: 'minutes' },
  { key: 'longBreakMinutes', i18n: 'longBreak', setter: 'setLongBreakMinutes', unit: 'minutes' },
  { key: 'longBreakInterval', i18n: 'interval', setter: 'setLongBreakInterval', unit: 'rounds' },
] as const satisfies readonly {
  key: DurationKey;
  i18n: string;
  setter: string;
  unit: string;
}[];

export function TimerSection() {
  const { t } = useTranslation('settings');
  const state = useSettingsStore(
    useShallow((s) => ({
      focusMinutes: s.focusMinutes,
      shortBreakMinutes: s.shortBreakMinutes,
      longBreakMinutes: s.longBreakMinutes,
      longBreakInterval: s.longBreakInterval,
      autoStartNext: s.autoStartNext,
      setFocusMinutes: s.setFocusMinutes,
      setShortBreakMinutes: s.setShortBreakMinutes,
      setLongBreakMinutes: s.setLongBreakMinutes,
      setLongBreakInterval: s.setLongBreakInterval,
      setAutoStartNext: s.setAutoStartNext,
    })),
  );

  return (
    <SettingsSection title={t('timer.title')} footer={t('timer.footer')}>
      {ROWS.map(({ key, i18n, setter, unit }) => (
        <SettingsRow
          key={key}
          title={t(`timer.${i18n}`)}
          control={
            <Stepper
              value={state[key]}
              onChange={state[setter]}
              min={SETTING_LIMITS[key].min}
              max={SETTING_LIMITS[key].max}
              valueText={t(`units.${unit}`, { value: state[key] })}
              label={t(`timer.${i18n}`)}
              decrementLabel={t(`timer.${i18n}Decrease`)}
              incrementLabel={t(`timer.${i18n}Increase`)}
            />
          }
        />
      ))}
      <SettingsRow
        title={t('timer.autoStart')}
        description={t('timer.autoStartHint')}
        control={
          <Switch
            value={state.autoStartNext}
            onValueChange={state.setAutoStartNext}
            label={t('timer.autoStart')}
          />
        }
      />
    </SettingsSection>
  );
}
