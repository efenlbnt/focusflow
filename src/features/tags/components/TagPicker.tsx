import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTimerStore } from '@/features/timer/timerStore';
import { Chip, useListMotion, useTheme } from '@/ui';
import { DISABLED_OPACITY } from '@/ui/components/constants';

import { useTagsStore } from '../tagsStore';
import { TagManagerSheet } from './TagManagerSheet';

export type TagPickerProps = {
  /** Pasifken soluk görünür, dokunulamaz ve ekran okuyucudan gizlenir. */
  disabled?: boolean;
};

/** Odak oturumunun etiketini seçmek için yatay chip listesi; son chip etiket yönetimini açar. */
export function TagPicker({ disabled = false }: TagPickerProps) {
  const { t } = useTranslation('timer');
  const { spacing } = useTheme();
  const listMotion = useListMotion();
  const tags = useTagsStore((store) => store.tags);
  const selectedTagId = useTimerStore((store) => store.selectedTagId);
  const selectTag = useTimerStore((store) => store.selectTag);
  const [managerVisible, setManagerVisible] = useState(false);

  return (
    <>
      <View
        testID="tag-picker"
        pointerEvents={disabled ? 'none' : 'auto'}
        accessibilityElementsHidden={disabled}
        importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'}
        style={{ opacity: disabled ? DISABLED_OPACITY : 1 }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          // Dikey boşluk, chip'lerin 44pt'lik dokunma alanının (hitSlop) kırpılmaması için.
          contentContainerStyle={{
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.xs,
          }}
        >
          <Chip
            label={t('tags.untagged')}
            selected={selectedTagId === null}
            onPress={() => selectTag(null)}
          />
          {tags.map((tag) => (
            <Animated.View key={tag.id} {...listMotion}>
              <Chip
                label={tag.name}
                color={tag.color}
                selected={selectedTagId === tag.id}
                onPress={() => selectTag(tag.id)}
              />
            </Animated.View>
          ))}
          <Chip label={t('tags.manage')} onPress={() => setManagerVisible(true)} />
        </ScrollView>
      </View>
      <TagManagerSheet visible={managerVisible} onClose={() => setManagerVisible(false)} />
    </>
  );
}
