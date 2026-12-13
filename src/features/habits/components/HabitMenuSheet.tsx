import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { Habit } from '@/db';
import { Button, Sheet, useTheme } from '@/ui';

export type HabitMenuSheetProps = {
  /** Menüsü açılan alışkanlık; null ise menü kapalıdır. */
  habit: Habit | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onArchive: () => void;
  onClose: () => void;
};

/** Uzun basınca açılan küçük eylem menüsü: yukarı/aşağı taşı, arşivle. */
export function HabitMenuSheet({
  habit,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onArchive,
  onClose,
}: HabitMenuSheetProps) {
  const { t } = useTranslation('habits');
  const { t: tCommon } = useTranslation();
  const { spacing } = useTheme();

  return (
    <Sheet visible={habit !== null} onClose={onClose} title={habit?.name}>
      <View style={{ gap: spacing.sm }}>
        {canMoveUp ? (
          <Button title={t('menu.moveUp')} icon="arrow-up" variant="secondary" onPress={onMoveUp} />
        ) : null}
        {canMoveDown ? (
          <Button
            title={t('menu.moveDown')}
            icon="arrow-down"
            variant="secondary"
            onPress={onMoveDown}
          />
        ) : null}
        <Button
          title={t('menu.archive')}
          icon="archive-outline"
          variant="secondary"
          onPress={onArchive}
        />
        <Button title={tCommon('common.cancel')} variant="ghost" onPress={onClose} />
      </View>
    </Sheet>
  );
}
