import { Stack, router } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { DEFAULT_SETTINGS, useSettingsStore } from '@/features/settings';

// Gerçek `app/_layout.tsx` db/migration/native modüllere bağlı olduğundan, aynı Stack.Protected
// yapısı sahte bir layout'ta sınanır (guard'lar `_layout.tsx` ile birebir aynı).
function FakeLayout() {
  const onboardingCompleted = useSettingsStore((s) => s.onboardingCompleted);
  return (
    <Stack>
      <Stack.Protected guard={!onboardingCompleted}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={onboardingCompleted}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  );
}

const routes = {
  _layout: FakeLayout,
  '(tabs)/index': () => <Text>sekmeler</Text>,
  onboarding: () => <Text>onboarding</Text>,
};

beforeEach(() => {
  useSettingsStore.getState().applyValues(DEFAULT_SETTINGS);
});

describe('onboarding guard', () => {
  it('tamamlanmışsa /onboarding açılınca sekmelere düşer', async () => {
    useSettingsStore.getState().setOnboardingCompleted(true);
    const screen = await renderRouter(routes, { initialUrl: '/onboarding' });

    expect(screen.getByText('sekmeler')).toBeOnTheScreen();
    expect(screen.queryByText('onboarding')).toBeNull();
  });

  it('tamamlanmamışsa onboarding açılır; tamamlanınca sekmelere geçer ve geri dönülemez', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('onboarding')).toBeOnTheScreen();

    await act(async () => useSettingsStore.getState().setOnboardingCompleted(true));

    expect(screen.getByText('sekmeler')).toBeOnTheScreen();
    expect(screen.queryByText('onboarding')).toBeNull();
    expect(router.canGoBack()).toBe(false);
  });
});
