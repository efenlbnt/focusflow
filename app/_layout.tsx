import '@/lib/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { db } from '@/db/client';
import { useDatabaseMigrations } from '@/db/migrate';
import { useHabitsStore } from '@/features/habits';
import { useTagsStore } from '@/features/tags';
import { startSessionRecorder } from '@/features/timer';
// Derin yol: expo-notifications native modülü barrel'ı import eden testlere girmesin.
import { startTimerNotifications } from '@/features/timer/timerNotifications';
import { configureNotifications } from '@/lib/notifications';
import { spacing, Text, ThemeProvider, useTheme } from '@/ui';

// Başlangıç rotası açıkça sekmeler; aksi halde router alfabetik olarak önce gelen `(dev)` grubunu açabiliyor.
export const unstable_settings = { anchor: '(tabs)' };

function RootStack() {
  const { colors, scheme } = useTheme();

  // MigrationGate'in altında çalışır: tablolar hazır, kaydedici ve etiketler güvenle başlar.
  useEffect(() => {
    useTagsStore.getState().load(db).catch(console.warn);
    useHabitsStore.getState().load(db).catch(console.warn);
    configureNotifications();
    const stopRecorder = startSessionRecorder(db);
    const stopNotifications = startTimerNotifications();
    return () => {
      stopRecorder();
      stopNotifications();
    };
  }, []);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(dev)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

// Migration'lar bitene kadar içerik render edilmez; ekranlar tabloların var olduğuna güvenebilir.
function MigrationGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { success, error } = useDatabaseMigrations();

  if (error) {
    return (
      <View style={[styles.error, { backgroundColor: colors.background }]}>
        <Text color="danger">{t('errors.databaseInit', { message: error.message })}</Text>
      </View>
    );
  }

  if (!success) return null;

  return children;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <MigrationGate>
        <RootStack />
      </MigrationGate>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
});
