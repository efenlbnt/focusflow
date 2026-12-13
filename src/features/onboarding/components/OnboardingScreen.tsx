import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { ensureNotificationPermission } from '@/lib/notifications';
import { Button, spacing, Text, useTheme } from '@/ui';

import { FocusVisual, HabitsVisual, StatsVisual } from './OnboardingVisuals';
import { PageDots } from './PageDots';

const PAGE_COUNT = 3;
const MAX_RING_SIZE = 240;
const RING_WIDTH_RATIO = 0.6;
const NOTIFY_ICON_SIZE = 20;

function Page({ width, title, body, children }: PageProps) {
  return (
    <ScrollView
      style={{ width }}
      contentContainerStyle={styles.page}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.visual}>{children}</View>
      <Text variant="title" accessibilityRole="header" style={styles.centered}>
        {title}
      </Text>
      <Text color="textMuted" style={styles.centered}>
        {body}
      </Text>
    </ScrollView>
  );
}

type PageProps = { width: number; title: string; body: string; children: ReactNode };

export function OnboardingScreen() {
  const { t } = useTranslation('onboarding');
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const setOnboardingCompleted = useSettingsStore((s) => s.setOnboardingCompleted);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const isLast = page === PAGE_COUNT - 1;

  // Yönlendirmeyi `app/_layout.tsx` içindeki Stack.Protected guard'ı yapar.
  const finish = () => setOnboardingCompleted(true);

  const allowNotifications = async () => {
    setBusy(true);
    try {
      // Sonuç ne olursa olsun devam edilir; izin reddi akışı engellemez.
      await ensureNotificationPermission();
    } catch (e) {
      console.warn(e);
    } finally {
      finish();
    }
  };

  const goNext = () => {
    const next = Math.min(page + 1, PAGE_COUNT - 1);
    setPage(next);
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const ringSize = Math.min(MAX_RING_SIZE, width * RING_WIDTH_RATIO);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm },
      ]}
    >
      <View style={styles.topBar}>
        {!isLast ? <Button title={t('skip')} variant="ghost" onPress={finish} /> : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        style={styles.pager}
      >
        <Page width={width} title={t('pages.focus.title')} body={t('pages.focus.body')}>
          <FocusVisual size={ringSize} />
        </Page>
        <Page width={width} title={t('pages.habits.title')} body={t('pages.habits.body')}>
          <HabitsVisual />
        </Page>
        <Page width={width} title={t('pages.stats.title')} body={t('pages.stats.body')}>
          <StatsVisual />
        </Page>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        <PageDots current={page} total={PAGE_COUNT} />
        {isLast ? (
          <View style={styles.actions}>
            <View style={styles.notify}>
              <Ionicons
                name="notifications-outline"
                size={NOTIFY_ICON_SIZE}
                color={colors.primary}
              />
              <Text variant="label" color="textMuted" style={styles.notifyText}>
                {t('pages.stats.notify')}
              </Text>
            </View>
            <Button
              title={t('allowNotifications')}
              icon="notifications"
              disabled={busy}
              onPress={() => void allowNotifications()}
            />
            <Button title={t('notNow')} variant="ghost" disabled={busy} onPress={finish} />
          </View>
        ) : (
          <View style={styles.actions}>
            <Button title={t('next')} onPress={goNext} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { minHeight: spacing.xxxl, alignItems: 'flex-end', paddingHorizontal: spacing.lg },
  pager: { flex: 1 },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  visual: { alignSelf: 'stretch', alignItems: 'center', marginBottom: spacing.lg },
  centered: { textAlign: 'center' },
  notify: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  notifyText: { flexShrink: 1 },
  footer: { gap: spacing.xl, paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  actions: { gap: spacing.sm },
});
