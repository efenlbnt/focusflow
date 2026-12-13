import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  ProgressRing,
  Sheet,
  Text,
  typography,
  useTheme,
  type ColorToken,
  type ThemePreference,
  type TypographyVariant,
} from '@/ui';

// Geliştirici vitrini: metinler bilinçli olarak sabit (i18n kapsamı dışında).

const THEME_PREFERENCES: ThemePreference[] = ['system', 'light', 'dark'];
const TYPOGRAPHY_VARIANTS = Object.keys(typography) as TypographyVariant[];
const PHASE_COLORS: ColorToken[] = ['phaseFocus', 'phaseShortBreak', 'phaseLongBreak'];
const FIXED_PROGRESS = [0.25, 0.5, 1];
const PROGRESS_STEP = 0.25;

const noop = () => {};

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function UiKitScreen() {
  const { colors, spacing, radius, scheme, preference, setThemePreference } = useTheme();
  const insets = useSafeAreaInsets();

  const [selectedChip, setSelectedChip] = useState<ColorToken>('phaseFocus');
  const [toggleChip, setToggleChip] = useState(true);
  const [progress, setProgress] = useState(PROGRESS_STEP);
  const [cardPresses, setCardPresses] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);

  const colorTokens = Object.keys(colors) as ColorToken[];
  const row = [styles.row, { gap: spacing.sm }];
  const smallRing = spacing.xxxl * 2;
  const largeRing = spacing.xxxl * 4;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        gap: spacing.xxl,
        padding: spacing.lg,
        paddingBottom: insets.bottom + spacing.xxl,
      }}
    >
      <Section title="Theme">
        <View style={row}>
          {THEME_PREFERENCES.map((option) => (
            <Chip
              key={option}
              label={option}
              selected={preference === option}
              onPress={() => setThemePreference(option)}
            />
          ))}
        </View>
        <Text variant="caption" color="textMuted">
          Active scheme: {scheme}
        </Text>
      </Section>

      <Section title="Colors">
        <View style={[styles.row, { gap: spacing.md }]}>
          {colorTokens.map((token) => (
            <View key={token} style={[styles.swatch, { gap: spacing.xs }]}>
              <View
                style={{
                  height: spacing.xxxl,
                  borderRadius: radius.sm,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: colors.border,
                  backgroundColor: colors[token],
                }}
              />
              <Text variant="caption" numberOfLines={1}>
                {token}
              </Text>
              <Text variant="caption" color="textMuted" numberOfLines={1}>
                {colors[token]}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Typography">
        {TYPOGRAPHY_VARIANTS.map((variant) => (
          <View key={variant}>
            <Text variant={variant}>{variant}</Text>
            <Text variant="caption" color="textMuted">
              {typography[variant].fontSize}/{typography[variant].lineHeight} ·{' '}
              {typography[variant].fontWeight}
            </Text>
          </View>
        ))}
      </Section>

      <Section title="Button">
        <Button title="Primary" onPress={noop} />
        <Button title="Secondary" variant="secondary" onPress={noop} />
        <Button title="Ghost" variant="ghost" onPress={noop} />
        <Button title="Disabled" disabled onPress={noop} />
        <Button title="With icon" icon="play" onPress={noop} />
        <Button title="Secondary with icon" variant="secondary" icon="refresh" onPress={noop} />
      </Section>

      <Section title="IconButton">
        <View style={row}>
          <IconButton name="play" accessibilityLabel="Play" onPress={noop} />
          <IconButton name="pause" accessibilityLabel="Pause" onPress={noop} />
          <IconButton name="close" accessibilityLabel="Close" onPress={noop} />
          <IconButton name="add" accessibilityLabel="Add (large)" size={32} onPress={noop} />
          <IconButton name="trash-outline" accessibilityLabel="Delete" disabled onPress={noop} />
        </View>
      </Section>

      <Section title="Chip">
        <View style={row}>
          <Chip
            label={toggleChip ? 'Selected' : 'Unselected'}
            selected={toggleChip}
            onPress={() => setToggleChip((value) => !value)}
          />
          <Chip label="Unselected" onPress={noop} />
        </View>
        <View style={row}>
          {PHASE_COLORS.map((token) => (
            <Chip
              key={token}
              label={token}
              color={colors[token]}
              selected={selectedChip === token}
              onPress={() => setSelectedChip(token)}
            />
          ))}
        </View>
      </Section>

      <Section title="Card">
        <Card>
          <Text variant="label">Static card</Text>
          <Text color="textMuted">Surface color, large radius and a small shadow.</Text>
        </Card>
        <Card onPress={() => setCardPresses((count) => count + 1)}>
          <Text variant="label">Pressable card</Text>
          <Text color="textMuted">Pressed {cardPresses} times.</Text>
        </Card>
      </Section>

      <Section title="ProgressRing">
        <View style={[styles.row, styles.centered, { gap: spacing.lg }]}>
          {FIXED_PROGRESS.map((value, index) => (
            <ProgressRing
              key={value}
              progress={value}
              size={smallRing}
              strokeWidth={spacing.sm}
              color={PHASE_COLORS[index]}
            >
              <Text variant="label">{value * 100}%</Text>
            </ProgressRing>
          ))}
        </View>
        <View style={styles.centered}>
          <ProgressRing progress={progress} size={largeRing}>
            <Text variant="display">{progress * 100}%</Text>
          </ProgressRing>
        </View>
        <Button
          title="Change progress"
          variant="secondary"
          icon="sync"
          onPress={() => setProgress((value) => (value >= 1 ? 0 : value + PROGRESS_STEP))}
        />
      </Section>

      <Section title="EmptyState">
        <Card>
          <EmptyState
            icon="leaf-outline"
            title="No habits yet"
            description="Add your first habit to start building a streak."
            action={{ title: 'Add habit', onPress: noop }}
          />
        </Card>
      </Section>

      <Section title="Sheet">
        <Button title="Open sheet" variant="secondary" onPress={() => setSheetVisible(true)} />
      </Section>

      <Sheet visible={sheetVisible} onClose={() => setSheetVisible(false)} title="Sheet title">
        <Text color="textMuted">Tap the backdrop or the button below to close this sheet.</Text>
        <Button title="Close" onPress={() => setSheetVisible(false)} />
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  centered: { alignItems: 'center', justifyContent: 'center' },
  swatch: { width: '30%' },
});
