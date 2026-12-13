import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Tag } from '@/db';
import { db } from '@/db/client';
import { Button, IconButton, Sheet, Text, useTheme } from '@/ui';

import { useTagsStore } from '../tagsStore';
import { TagForm } from './TagForm';

export type TagManagerSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// Liste uzasa da sheet ekranı kaplamasın; fazlası kaydırılır.
const LIST_MAX_HEIGHT_RATIO = 0.4;

/** Etiket listesi ile ekleme / düzenleme formu arasında geçiş yapan alt sayfa. */
export function TagManagerSheet({ visible, onClose }: TagManagerSheetProps) {
  const { t } = useTranslation('timer');
  const { t: tCommon } = useTranslation();
  const { spacing, radius } = useTheme();
  const { height } = useWindowDimensions();
  const tags = useTagsStore((store) => store.tags);
  const deleteTag = useTagsStore((store) => store.deleteTag);
  // null: liste görünümü; `tag: null`: yeni etiket formu.
  const [form, setForm] = useState<{ tag: Tag | null } | null>(null);

  const close = () => {
    setForm(null);
    onClose();
  };

  const confirmDelete = (tag: Tag) => {
    Alert.alert(t('tags.deleteTitle'), t('tags.deleteMessage', { name: tag.name }), [
      { text: tCommon('common.cancel'), style: 'cancel' },
      {
        text: tCommon('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteTag(db, tag.id).catch(() => Alert.alert(t('tags.errors.generic')));
        },
      },
    ]);
  };

  const title = !form ? t('tags.title') : form.tag ? t('tags.editTitle') : t('tags.new');

  return (
    <Sheet visible={visible} onClose={close} title={title}>
      {form ? (
        <TagForm tag={form.tag} onDone={() => setForm(null)} />
      ) : (
        <>
          {tags.length === 0 ? (
            <Text color="textMuted">{t('tags.empty')}</Text>
          ) : (
            <ScrollView style={{ maxHeight: height * LIST_MAX_HEIGHT_RATIO }}>
              {tags.map((tag) => (
                <View key={tag.id} style={[styles.row, { gap: spacing.sm }]}>
                  <View
                    style={{
                      width: spacing.md,
                      height: spacing.md,
                      borderRadius: radius.full,
                      backgroundColor: tag.color,
                    }}
                  />
                  <Text numberOfLines={1} style={styles.name}>
                    {tag.name}
                  </Text>
                  <IconButton
                    name="create-outline"
                    accessibilityLabel={t('tags.editLabel', { name: tag.name })}
                    color="textMuted"
                    onPress={() => setForm({ tag })}
                  />
                  <IconButton
                    name="trash-outline"
                    accessibilityLabel={t('tags.deleteLabel', { name: tag.name })}
                    color="danger"
                    onPress={() => confirmDelete(tag)}
                  />
                </View>
              ))}
            </ScrollView>
          )}
          <Button title={t('tags.new')} icon="add" onPress={() => setForm({ tag: null })} />
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1 },
});
