import { Redirect, Stack } from 'expo-router';

import { useTheme } from '@/ui';

// Geliştirici rotaları: üretim derlemesinde içerik göstermeden ana ekrana yönlendirir.
export default function DevLayout() {
  const { colors } = useTheme();

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="ui-kit" options={{ title: 'UI Kit' }} />
    </Stack>
  );
}
