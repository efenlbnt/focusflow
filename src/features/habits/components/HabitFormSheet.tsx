import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import type { Habit } from '@/db';
import { db } from '@/db/client';
import { Button, Chip, Sheet, Text, TextField, useTheme } from '@/ui';
import { MIN_TOUCH_TARGET, PRESSED_OPACITY } from '@/ui/components/constants';

import {
  HABIT_COLORS,
  HABIT_ICONS,
  HABIT_NAME_MAX_LENGTH,
  useHabitsStore,
  type HabitNameError,
  type HabitTargetDaysError,
} from '../habitsStore';

export type HabitFormSheetProps = {
  visible: boolean;
  /** Düzenlenecek alışkanlık; null ise yeni alışkanlık oluşturulur. */
  habit: Habit | null;
  onClose: () => void;
};

type FormError = HabitNameError | HabitTargetDaysError | 'notFound' | 'generic';

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const SELECTED_BORDER_WIDTH = 2;
// Form uzasa da sheet ekranı kaplamasın; fazlası kaydırılır.
const FORM_MAX_HEIGHT_RATIO = 0.6;

function sameDays(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && b.every((day) => a.includes(day));
}

/** Haftanın ilk günü dile göre: tr Pazartesi, diğerleri Pazar. */
function weekOrder(language: string): number[] {
  return language.startsWith('tr') ? [1, 2, 3, 4, 5, 6, 0] : ALL_DAYS;
}

export function HabitFormSheet({ visible, habit, onClose }: HabitFormSheetProps) {
  const { t } = useTranslation('habits');
  const title = habit ? t('form.editTitle') : t('form.newTitle');

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <HabitForm key={habit?.id ?? 'new'} habit={habit} onDone={onClose} />
    </Sheet>
  );
}

function HabitForm({ habit, onDone }: { habit: Habit | null; onDone: () => void }) {
  const { t, i18n } = useTranslation('habits');
  const { t: tCommon } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { height } = useWindowDimensions();
  const createHabit = useHabitsStore((store) => store.createHabit);
  const updateHabit = useHabitsStore((store) => store.updateHabit);
  const archiveHabit = useHabitsStore((store) => store.archiveHabit);
  const deleteHabit = useHabitsStore((store) => store.deleteHabit);

  const [name, setName] = useState(habit?.name ?? '');
  const [icon, setIcon] = useState<string>(habit?.icon ?? HABIT_ICONS[0]);
  const [color, setColor] = useState<string>(habit?.color ?? HABIT_COLORS[0]);
  const [targetDays, setTargetDays] = useState<number[]>(habit?.targetDays ?? ALL_DAYS);
  const [error, setError] = useState<FormError | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleDay = (day: number) =>
    setTargetDays((days) => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day]));

  const run = async (action: () => Promise<void>) => {
    setSaving(true);
    try {
      await action();
    } catch {
      setError('generic');
    } finally {
      setSaving(false);
    }
  };

  const save = () =>
    run(async () => {
      const data = { name, icon, color, targetDays };
      const result = habit ? await updateHabit(db, habit.id, data) : await createHabit(db, data);
      if (result.ok) onDone();
      else setError(result.error);
    });

  const archive = (target: Habit) =>
    run(async () => {
      await archiveHabit(db, target.id);
      onDone();
    });

  const confirmDelete = (target: Habit) => {
    Alert.alert(t('form.deleteTitle'), t('form.deleteMessage', { name: target.name }), [
      { text: tCommon('common.cancel'), style: 'cancel' },
      {
        text: tCommon('common.delete'),
        style: 'destructive',
        onPress: () => {
          void run(async () => {
            await deleteHabit(db, target.id);
            onDone();
          });
        },
      },
    ]);
  };

  const nameError =
    error === 'empty' || error === 'tooLong'
      ? t(`form.errors.${error}`, { max: HABIT_NAME_MAX_LENGTH })
      : undefined;
  const otherError = error && !nameError && error !== 'noDays' ? t(`form.errors.${error}`) : null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ maxHeight: height * FORM_MAX_HEIGHT_RATIO }}
        contentContainerStyle={{ gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <TextField
          label={t('form.name')}
          placeholder={t('form.namePlaceholder')}
          value={name}
          onChangeText={setName}
          error={nameError}
        />

        <View style={{ gap: spacing.sm }}>
          <Text variant="label" color="textMuted">
            {t('form.icon')}
          </Text>
          <View style={styles.wrap}>
            {HABIT_ICONS.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={option}
                accessibilityState={{ selected: icon === option }}
                onPress={() => setIcon(option)}
                style={({ pressed }) => [
                  styles.option,
                  {
                    borderRadius: radius.full,
                    borderColor: icon === option ? colors.primary : 'transparent',
                    backgroundColor: icon === option ? colors.surface : 'transparent',
                    opacity: pressed ? PRESSED_OPACITY : 1,
                  },
                ]}
              >
                <Text variant="heading">{option}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="label" color="textMuted">
            {t('form.color')}
          </Text>
          <View style={styles.wrap}>
            {HABIT_COLORS.map((option, index) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={t('form.colorOption', { index: index + 1 })}
                accessibilityState={{ selected: color === option }}
                onPress={() => setColor(option)}
                style={({ pressed }) => [
                  styles.option,
                  {
                    borderRadius: radius.full,
                    borderColor: color === option ? colors.primary : 'transparent',
                    backgroundColor: colors.surface,
                    opacity: pressed ? PRESSED_OPACITY : 1,
                  },
                ]}
              >
                <View
                  style={{
                    width: spacing.xl,
                    height: spacing.xl,
                    borderRadius: radius.full,
                    backgroundColor: option,
                  }}
                />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="label" color="textMuted">
            {t('form.days')}
          </Text>
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            <Chip
              label={t('form.everyDay')}
              selected={sameDays(targetDays, ALL_DAYS)}
              onPress={() => setTargetDays(ALL_DAYS)}
            />
            <Chip
              label={t('form.weekdays')}
              selected={sameDays(targetDays, WEEKDAYS)}
              onPress={() => setTargetDays(WEEKDAYS)}
            />
          </View>
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {weekOrder(i18n.language).map((day) => (
              <Chip
                key={day}
                label={t(`days.${DAY_KEYS[day]}`)}
                selected={targetDays.includes(day)}
                onPress={() => toggleDay(day)}
              />
            ))}
          </View>
          {error === 'noDays' ? (
            <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
              {t('form.errors.noDays')}
            </Text>
          ) : null}
        </View>

        {otherError ? (
          <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
            {otherError}
          </Text>
        ) : null}
      </ScrollView>

      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        <View style={[styles.actions, { gap: spacing.sm }]}>
          <View style={styles.action}>
            <Button title={tCommon('common.cancel')} variant="secondary" onPress={onDone} />
          </View>
          <View style={styles.action}>
            <Button title={tCommon('common.save')} disabled={saving} onPress={() => void save()} />
          </View>
        </View>
        {habit ? (
          <View style={[styles.actions, { gap: spacing.sm }]}>
            <View style={styles.action}>
              <Button
                title={t('form.archive')}
                variant="ghost"
                disabled={saving}
                onPress={() => void archive(habit)}
              />
            </View>
            <View style={styles.action}>
              <Button
                title={t('form.delete')}
                variant="ghost"
                disabled={saving}
                onPress={() => confirmDelete(habit)}
              />
            </View>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  option: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: SELECTED_BORDER_WIDTH,
  },
  actions: { flexDirection: 'row' },
  action: { flex: 1 },
});
