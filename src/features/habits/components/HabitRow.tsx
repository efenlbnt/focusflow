import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Habit } from '@/db';
import { db } from '@/db/client';
import { Text, useListMotion, useTheme } from '@/ui';
import { PRESSED_OPACITY } from '@/ui/components/constants';

import { useHabitsStore } from '../habitsStore';
import { currentStreak, isTargetDay, lastNDays } from '../streak';
import { HabitCheckbox } from './HabitCheckbox';
import { WeekDots } from './WeekDots';

export type HabitRowProps = {
  habit: Habit;
  todayKey: string;
  onEdit: () => void;
  onOpenMenu: () => void;
};

const WEEK_DAYS = 7;
// Kullanıcının seçtiği renk üzerine eklenen yarı saydam arka plan (onaltılık alfa ~%15).
const ICON_BACKGROUND_ALPHA = '26';
const POP_SCALE = 1.2;
const POP_HALF_MS = 100;
// Boş işaret kümesi paylaşılır; her render'da yeni Set oluşup gereksiz render tetiklenmesin.
const EMPTY_DONE: ReadonlySet<string> = new Set();

export function HabitRow({ habit, todayKey, onEdit, onOpenMenu }: HabitRowProps) {
  const { t } = useTranslation('habits');
  const { colors, spacing, radius, shadows } = useTheme();
  const doneDates = useHabitsStore((store) => store.doneByHabit[habit.id] ?? EMPTY_DONE);
  const toggleToday = useHabitsStore((store) => store.toggleToday);
  const listMotion = useListMotion();
  const reduceMotion = useReducedMotion();
  const popScale = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: popScale.value }] }));

  const isTargetToday = isTargetDay(habit.targetDays, todayKey);
  const doneToday = doneDates.has(todayKey);
  const streak = currentStreak(doneDates, habit.targetDays, todayKey);
  const days = lastNDays(doneDates, habit.targetDays, todayKey, WEEK_DAYS);

  // Seri yalnızca bir artınca (ilk yükleme sıçraması hariç) kısa bir "pop" oynar.
  const previousStreak = useRef(streak);
  useEffect(() => {
    if (streak === previousStreak.current + 1 && !reduceMotion) {
      popScale.set(
        withSequence(
          withTiming(POP_SCALE, { duration: POP_HALF_MS }),
          withTiming(1, { duration: POP_HALF_MS }),
        ),
      );
    }
    previousStreak.current = streak;
  }, [streak, reduceMotion, popScale]);

  const status = !isTargetToday
    ? t('status.offDay')
    : doneToday
      ? t('status.done')
      : t('status.pending');
  const streakText = streak > 0 ? t('streak', { count: streak }) : t('noStreak');

  return (
    <Animated.View
      {...listMotion}
      style={[
        styles.row,
        shadows.sm,
        {
          gap: spacing.sm,
          paddingLeft: spacing.lg,
          paddingRight: spacing.sm,
          paddingVertical: spacing.md,
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('rowLabel', { name: habit.name, streak: streakText, status })}
        accessibilityHint={t('rowHint')}
        onPress={onEdit}
        onLongPress={onOpenMenu}
        style={({ pressed }) => [
          styles.main,
          {
            gap: spacing.md,
            opacity: pressed ? PRESSED_OPACITY : 1,
          },
        ]}
      >
        <View
          style={[
            styles.icon,
            {
              width: spacing.xxxl,
              height: spacing.xxxl,
              borderRadius: radius.full,
              backgroundColor: `${habit.color}${ICON_BACKGROUND_ALPHA}`,
            },
          ]}
        >
          <Text variant="heading">{habit.icon}</Text>
        </View>
        <View style={[styles.info, { gap: spacing.xs }]}>
          <Text variant="body" numberOfLines={1}>
            {habit.name}
          </Text>
          <View style={[styles.meta, { gap: spacing.sm }]}>
            {streak > 0 ? (
              <Animated.View style={popStyle}>
                <Text variant="caption" color="textMuted">
                  {`🔥 ${streak}`}
                </Text>
              </Animated.View>
            ) : null}
            <WeekDots days={days} color={habit.color} />
          </View>
        </View>
      </Pressable>
      <HabitCheckbox
        checked={doneToday}
        disabled={!isTargetToday}
        color={habit.color}
        accessibilityLabel={t('checkLabel', { name: habit.name })}
        onToggle={() => toggleToday(db, habit.id, todayKey)}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center' },
});
