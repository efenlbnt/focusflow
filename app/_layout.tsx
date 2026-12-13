import '@/lib/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { db } from '@/db/client';
import { useDatabaseMigrations } from '@/db/migrate';
import { useHabitsStore } from '@/features/habits';
import { startHabitReminder } from '@/features/settings/reminder';
import { toTimerConfig, useSettingsStore } from '@/features/settings/settingsStore';
import { useTagsStore } from '@/features/tags';
import { startSessionRecorder, useTimerStore } from '@/features/timer';
import { startAutoAdvance } from '@/features/timer/autoAdvance';
// Derin yol: expo-notifications native modülü barrel'ı import eden testlere girmesin.
import { startTimerNotifications } from '@/features/timer/timerNotifications';
import { useSyncLanguage } from '@/lib/i18n/useSyncLanguage';
import { configureNotifications } from '@/lib/notifications';
import { spacing, Text, ThemeProvider, useTheme } from '@/ui';

// Başlangıç rotası açıkça sekmeler; aksi halde router alfabetik olarak önce gelen `(dev)` grubunu açabiliyor.
export const unstable_settings = { anchor: '(tabs)' };

function RootStack() {
  const { colors, scheme } = useTheme();
  const onboardingCompleted = useSettingsStore((s) => s.onboardingCompleted);

  // MigrationGate'in altında çalışır: tablolar hazır, kaydedici ve etiketler güvenle başlar.
  useEffect(() => {
    useTagsStore.getState().load(db).catch(console.warn);
    useHabitsStore.getState().load(db).catch(console.warn);
    configureNotifications();
    const stopRecorder = startSessionRecorder(db);
    const stopNotifications = startTimerNotifications();
    // Sıra önemli: otomatik ilerletme kaydedici ve bildirimden sonra abone olmalı (bkz. autoAdvance.ts).
    const stopAutoAdvance = startAutoAdvance();
    const stopReminder = startHabitReminder();

    // Ayarlardaki süreler zamanlayıcıya akar: değişimde (ayar rehidrasyonu da abonelikten gelir) ve zamanlayıcı rehidrasyonu bitince.
    const applyTimerConfig = () =>
      useTimerStore.getState().setConfig(toTimerConfig(useSettingsStore.getState()));
    applyTimerConfig();
    const stopConfigSync = [
      useSettingsStore.subscribe(applyTimerConfig),
      useTimerStore.persist.onFinishHydration(applyTimerConfig),
    ];
    return () => {
      stopRecorder();
      stopNotifications();
      stopAutoAdvance();
      stopReminder();
      stopConfigSync.forEach((stop) => stop());
    };
  }, []);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
        {/* Guard'lar ilk karede doğru rotayı seçer (sekmeler görünüp onboarding'e atlamaz); durum değişince router kendisi yönlendirir. */}
        <Stack.Protected guard={!onboardingCompleted}>
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={onboardingCompleted}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(dev)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

/** Kalıcı ayarların rehidrasyonu bitti mi (ilk karede varsayılan tema/dil titremesini önler). */
function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    useSettingsStore.persist.onFinishHydration,
    useSettingsStore.persist.hasHydrated,
  );
}

// Migration'lar ve ayar rehidrasyonu bitene kadar içerik render edilmez; ekranlar tabloların var olduğuna güvenebilir.
function MigrationGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { success, error } = useDatabaseMigrations();
  const settingsHydrated = useSettingsHydrated();

  if (error) {
    return (
      <View style={[styles.error, { backgroundColor: colors.background }]}>
        <Text color="danger">{t('errors.databaseInit', { message: error.message })}</Text>
      </View>
    );
  }

  if (!success || !settingsHydrated) return null;

  return children;
}

export default function RootLayout() {
  useSyncLanguage(useSettingsStore((s) => s.language));
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  return (
    <ThemeProvider preference={theme} onPreferenceChange={setTheme}>
      <MigrationGate>
        <RootStack />
      </MigrationGate>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
});
