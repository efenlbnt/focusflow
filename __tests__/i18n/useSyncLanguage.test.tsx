import { act, render, screen } from '@testing-library/react-native';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { DEFAULT_SETTINGS, useSettingsStore } from '@/features/settings/settingsStore';
import i18n from '@/lib/i18n';
import { useSyncLanguage } from '@/lib/i18n/useSyncLanguage';

function Probe() {
  useSyncLanguage(useSettingsStore((s) => s.language));
  const { t } = useTranslation('settings');
  return <Text>{t('timer.title')}</Text>;
}

afterEach(async () => {
  useSettingsStore.setState(DEFAULT_SETTINGS);
  await i18n.changeLanguage('tr');
});

describe('useSyncLanguage', () => {
  it('ayardaki dil değişince render edilmiş metin yeniden başlatmadan değişir', async () => {
    const titleIn = (lng: string) => i18n.getFixedT(lng, 'settings')('timer.title');
    useSettingsStore.getState().setLanguage('en');
    await render(<Probe />);
    expect(screen.getByText(titleIn('en'))).toBeTruthy();

    await act(async () => useSettingsStore.getState().setLanguage('tr'));

    expect(screen.getByText(titleIn('tr'))).toBeTruthy();
    expect(titleIn('tr')).not.toBe(titleIn('en'));
  });
});
