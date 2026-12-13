import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useTheme } from '@/ui';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

// Ionicons'ın `color` prop'u React Native'in ColorValue tipinden dar olduğu için renk `style` ile verilir.
function tabIcon(name: IoniconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} style={{ color }} />;
  }
  return TabIcon;
}

// TODO(adım 07): başlıklar i18n anahtarlarına taşınacak.
export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.surface, borderBottomColor: colors.border },
        headerTintColor: colors.text,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Odak', tabBarIcon: tabIcon('timer-outline') }} />
      <Tabs.Screen
        name="habits"
        options={{ title: 'Alışkanlıklar', tabBarIcon: tabIcon('checkbox-outline') }}
      />
      <Tabs.Screen
        name="stats"
        options={{ title: 'İstatistik', tabBarIcon: tabIcon('stats-chart-outline') }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Ayarlar', tabBarIcon: tabIcon('settings-outline') }}
      />
    </Tabs>
  );
}
