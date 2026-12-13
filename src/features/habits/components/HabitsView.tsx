import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { Habit } from '@/db';
import { db } from '@/db/client';
import { Button, EmptyState, IconButton, Text, useListMotion, useTheme } from '@/ui';
import { MIN_TOUCH_TARGET, PRESSED_OPACITY } from '@/ui/components/constants';

import { useHabitsStore } from '../habitsStore';
import { useTodayKey } from '../useTodayKey';
import { HabitFormSheet } from './HabitFormSheet';
import { HabitMenuSheet } from './HabitMenuSheet';
import { HabitRow } from './HabitRow';

// null: form kapalı; `habit: null`: yeni alışkanlık formu.
type Editor = { habit: Habit | null } | null;

export function HabitsView() {
  const { t } = useTranslation('habits');
  const { colors, spacing, radius } = useTheme();
  const todayKey = useTodayKey();
  const listMotion = useListMotion();
  const habits = useHabitsStore((store) => store.habits);
  const archivedHabits = useHabitsStore((store) => store.archivedHabits);
  const loaded = useHabitsStore((store) => store.loaded);
  const reorder = useHabitsStore((store) => store.reorder);
  const archiveHabit = useHabitsStore((store) => store.archiveHabit);
  const unarchiveHabit = useHabitsStore((store) => store.unarchiveHabit);

  const [editor, setEditor] = useState<Editor>(null);
  const [menuHabit, setMenuHabit] = useState<Habit | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const showError = (error: unknown) => {
    console.warn(error);
    Alert.alert(t('errors.generic'));
  };

  const openNew = () => setEditor({ habit: null });
  const menuIndex = menuHabit ? habits.findIndex((habit) => habit.id === menuHabit.id) : -1;

  const move = (offset: -1 | 1) => {
    const ids = habits.map((habit) => habit.id);
    const target = menuIndex + offset;
    if (menuIndex < 0 || target < 0 || target >= ids.length) return;
    [ids[menuIndex], ids[target]] = [ids[target], ids[menuIndex]];
    setMenuHabit(null);
    reorder(db, ids).catch(showError);
  };

  const archiveFromMenu = () => {
    if (!menuHabit) return;
    const { id } = menuHabit;
    setMenuHabit(null);
    archiveHabit(db, id).catch(showError);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingHorizontal: spacing.sm }]}>
        <IconButton name="add" accessibilityLabel={t('add')} onPress={openNew} />
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xl,
          gap: spacing.md,
        }}
      >
        {loaded && habits.length === 0 ? (
          <EmptyState
            icon="checkbox-outline"
            title={t('empty.title')}
            description={t('empty.description')}
            action={{ title: t('empty.action'), onPress: openNew }}
          />
        ) : null}
        {habits.map((habit) => (
          <HabitRow
            key={habit.id}
            habit={habit}
            todayKey={todayKey}
            onEdit={() => setEditor({ habit })}
            onOpenMenu={() => setMenuHabit(habit)}
          />
        ))}

        {archivedHabits.length > 0 ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: archiveOpen }}
              onPress={() => setArchiveOpen((open) => !open)}
              style={({ pressed }) => [
                styles.archiveHeader,
                { gap: spacing.sm, opacity: pressed ? PRESSED_OPACITY : 1 },
              ]}
            >
              <Ionicons
                name={archiveOpen ? 'chevron-down' : 'chevron-forward'}
                size={spacing.lg}
                color={colors.textMuted}
              />
              <Text variant="label" color="textMuted">
                {t('archived.title', { count: archivedHabits.length })}
              </Text>
            </Pressable>
            {archiveOpen
              ? archivedHabits.map((habit) => (
                  <Animated.View
                    key={habit.id}
                    {...listMotion}
                    style={[
                      styles.archivedRow,
                      {
                        gap: spacing.md,
                        paddingLeft: spacing.lg,
                        paddingRight: spacing.sm,
                        borderRadius: radius.lg,
                        backgroundColor: colors.surface,
                      },
                    ]}
                  >
                    <Text variant="heading">{habit.icon}</Text>
                    <Text color="textMuted" numberOfLines={1} style={styles.archivedName}>
                      {habit.name}
                    </Text>
                    <Button
                      title={t('archived.restore')}
                      accessibilityLabel={t('archived.restoreLabel', { name: habit.name })}
                      variant="ghost"
                      onPress={() => {
                        unarchiveHabit(db, habit.id).catch(showError);
                      }}
                    />
                  </Animated.View>
                ))
              : null}
          </View>
        ) : null}
      </ScrollView>

      <HabitFormSheet
        visible={editor !== null}
        habit={editor?.habit ?? null}
        onClose={() => setEditor(null)}
      />
      <HabitMenuSheet
        habit={menuHabit}
        canMoveUp={menuIndex > 0}
        canMoveDown={menuIndex >= 0 && menuIndex < habits.length - 1}
        onMoveUp={() => move(-1)}
        onMoveDown={() => move(1)}
        onArchive={archiveFromMenu}
        onClose={() => setMenuHabit(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'flex-end' },
  archiveHeader: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH_TARGET },
  archivedRow: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH_TARGET },
  archivedName: { flex: 1 },
});
