import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Tag } from '@/db';
import { db } from '@/db/client';
import { Button, Text, TextField, useTheme } from '@/ui';
import { MIN_TOUCH_TARGET, PRESSED_OPACITY } from '@/ui/components/constants';

import { TAG_COLORS, TAG_NAME_MAX_LENGTH, useTagsStore, type TagNameError } from '../tagsStore';

export type TagFormProps = {
  /** Düzenlenecek etiket; null ise yeni etiket oluşturulur. */
  tag: Tag | null;
  /** Kaydedildiğinde ya da vazgeçildiğinde çağrılır. */
  onDone: () => void;
};

type TagFormError = TagNameError | 'notFound' | 'generic';

const SWATCH_BORDER_WIDTH = 2;

/**
 * iOS'ta klavye yüksekliği. Form alt sayfanın dibinde durduğundan klavye açılınca altına bu kadar
 * boşluk eklenir; Android'de pencere klavyeye göre kendisi yeniden boyutlanır.
 */
function useIosKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillShow', (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardWillHide', (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return height;
}

export function TagForm({ tag, onDone }: TagFormProps) {
  const { t } = useTranslation('timer');
  const { t: tCommon } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useIosKeyboardHeight();
  const createTag = useTagsStore((store) => store.createTag);
  const updateTag = useTagsStore((store) => store.updateTag);

  const [name, setName] = useState(tag?.name ?? '');
  const [color, setColor] = useState<string>(tag?.color ?? TAG_COLORS[0]);
  const [error, setError] = useState<TagFormError | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const result = tag
        ? await updateTag(db, tag.id, { name, color })
        : await createTag(db, { name, color });
      if (result.ok) onDone();
      else setError(result.error);
    } catch {
      setError('generic');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <TextField
        label={t('tags.nameLabel')}
        placeholder={t('tags.namePlaceholder')}
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError(null);
        }}
        error={error ? t(`tags.errors.${error}`, { max: TAG_NAME_MAX_LENGTH }) : undefined}
      />
      <View style={{ gap: spacing.xs }}>
        <Text variant="label" color="textMuted">
          {t('tags.colorLabel')}
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('tags.colorLabel')}
          style={styles.swatches}
        >
          {TAG_COLORS.map((option, index) => {
            const selected = option === color;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={t('tags.colorOption', {
                  index: index + 1,
                  total: TAG_COLORS.length,
                })}
                accessibilityState={{ checked: selected }}
                onPress={() => setColor(option)}
                style={({ pressed }) => [
                  styles.swatch,
                  {
                    borderRadius: radius.full,
                    // Seçili değilken çerçeve sheet zeminiyle aynı renkte (görünmez).
                    borderColor: selected ? colors.text : colors.surfaceElevated,
                    opacity: pressed ? PRESSED_OPACITY : 1,
                  },
                ]}
              >
                <View
                  style={{
                    width: spacing.xxl,
                    height: spacing.xxl,
                    borderRadius: radius.full,
                    backgroundColor: option,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={[styles.actions, { gap: spacing.sm }]}>
        <View style={styles.action}>
          <Button title={tCommon('common.cancel')} variant="secondary" onPress={onDone} />
        </View>
        <View style={styles.action}>
          <Button title={tCommon('common.save')} disabled={saving} onPress={save} />
        </View>
      </View>
      {keyboardHeight > 0 ? (
        <View style={{ height: Math.max(0, keyboardHeight - insets.bottom - spacing.xl) }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', flexWrap: 'wrap' },
  swatch: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: SWATCH_BORDER_WIDTH,
  },
  actions: { flexDirection: 'row' },
  action: { flex: 1 },
});
