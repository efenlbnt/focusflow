import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { db } from '@/db/client';
import { useHabitsStore } from '@/features/habits';
import { useTodayKey } from '@/features/habits/useTodayKey';
import { useTagsStore } from '@/features/tags';
import { addDays, toDateKey } from '@/lib/date';
import { Button, EmptyState, Text, useTheme } from '@/ui';

import {
  bestHabitStreak,
  focusByTag,
  habitCompletion,
  heatmapLevels,
  minutesByDayMap,
  mostProductiveHour,
  summary,
  weeklyFocus,
  type WeekStartsOn,
} from '../aggregate';
import { useStatsData } from '../useStatsData';
import { HabitCompletionList } from './HabitCompletionList';
import { Heatmap } from './Heatmap';
import { StatsSection } from './StatsSection';
import { SummaryCards } from './SummaryCards';
import { TagDonut } from './TagDonut';
import { WeeklyChart } from './WeeklyChart';

const HEATMAP_DAYS = 365;
const TAG_WINDOW_DAYS = 30;
const HABIT_WINDOW_DAYS = 30;
// Yüklenen veri aralığı (`STATS_LOOKBACK_DAYS`) 52 haftayı kapsar.
const MIN_WEEK_OFFSET = -52;

const pad = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export function StatsView() {
  const { t, i18n } = useTranslation('stats');
  const { colors, spacing } = useTheme();
  const todayKey = useTodayKey();
  const { loading, error, sessions, refresh } = useStatsData(db);
  const tags = useTagsStore((store) => store.tags);
  const habits = useHabitsStore((store) => store.habits);
  const doneByHabit = useHabitsStore((store) => store.doneByHabit);
  const [weekOffset, setWeekOffset] = useState(0);

  if (error && sessions.length === 0) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="alert-circle-outline"
          title={t('error.title')}
          description={t('error.description')}
          action={{ title: t('error.retry'), onPress: () => void refresh() }}
        />
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('loading')} />
      </View>
    );
  }

  // Haftanın ilk günü dile göre: Türkçe Pazartesi, diğerleri Pazar.
  const weekStartsOn: WeekStartsOn = i18n.language.startsWith('tr') ? 1 : 0;
  const hasSessions = sessions.length > 0;

  const week = weeklyFocus(sessions, todayKey, weekOffset, weekStartsOn);
  const tagWindowStart = addDays(todayKey, -(TAG_WINDOW_DAYS - 1));
  const recentSessions = sessions.filter(
    (session) => toDateKey(new Date(session.startedAt)) >= tagWindowStart,
  );
  const heatmapDays = heatmapLevels(
    minutesByDayMap(sessions),
    addDays(todayKey, -(HEATMAP_DAYS - 1)),
    todayKey,
  );
  const hour = mostProductiveHour(sessions);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
      {error ? (
        <View style={[styles.stale, { gap: spacing.sm }]} accessibilityRole="alert">
          <Text variant="label" color="textMuted" style={styles.staleText}>
            {t('error.stale')}
          </Text>
          <Button title={t('error.retry')} variant="secondary" onPress={() => void refresh()} />
        </View>
      ) : null}
      <SummaryCards
        summary={summary(sessions, todayKey, weekStartsOn)}
        bestStreak={bestHabitStreak(habits, doneByHabit, todayKey)}
      />
      {hasSessions ? (
        <>
          <WeeklyChart
            week={week}
            todayKey={todayKey}
            language={i18n.language}
            canGoPrevious={weekOffset > MIN_WEEK_OFFSET}
            canGoNext={weekOffset < 0}
            onPrevious={() => setWeekOffset((offset) => Math.max(MIN_WEEK_OFFSET, offset - 1))}
            onNext={() => setWeekOffset((offset) => Math.min(0, offset + 1))}
          />
          <TagDonut rows={focusByTag(recentSessions, tags)} />
          <Heatmap days={heatmapDays} weekStartsOn={weekStartsOn} language={i18n.language} />
          {hour !== null ? (
            <Text variant="label" color="textMuted" style={styles.hour}>
              {t('productive.label', { from: pad(hour), to: pad((hour + 1) % 24) })}
            </Text>
          ) : null}
        </>
      ) : (
        <StatsSection title={t('weekly.title')}>
          <EmptyState
            icon="bar-chart-outline"
            title={t('empty.title')}
            description={t('empty.description')}
          />
        </StatsSection>
      )}
      <HabitCompletionList
        items={habitCompletion(habits, doneByHabit, todayKey, HABIT_WINDOW_DAYS)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hour: { textAlign: 'center' },
  stale: { alignItems: 'center' },
  staleText: { textAlign: 'center' },
});
