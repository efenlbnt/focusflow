import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { ProgressRing, Text, useTheme, type ColorToken } from '@/ui';

import { getRemainingMs, type TimerPhase, type TimerState } from '../timerMachine';

export type TimerRingProps = {
  state: TimerState;
  /** Güncel an (epoch ms); kalan süre bundan hesaplanır. */
  now: number;
  size: number;
};

const PHASE_COLOR: Record<TimerPhase, ColorToken> = {
  focus: 'phaseFocus',
  shortBreak: 'phaseShortBreak',
  longBreak: 'phaseLongBreak',
};

const PHASE_FADE_MS = 250;

const pad = (value: number) => String(value).padStart(2, '0');

export function TimerRing({ state, now, size }: TimerRingProps) {
  const { t } = useTranslation('timer');
  const { spacing } = useTheme();
  const reduceMotion = useReducedMotion();

  const totalMs = state.phaseDurationSec * 1000;
  const remainingMs = getRemainingMs(state, now);
  // Yukarı yuvarlanır: 24:59.4 kaldıysa 25:00 görünür, 00:00 yalnızca süre gerçekten dolunca yazar.
  const remainingSec = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(remainingSec / 60);
  const seconds = remainingSec % 60;

  const phase = t(`phase.${state.phase}`);
  const color = PHASE_COLOR[state.phase];
  const strokeWidth = spacing.md;

  const accessibilityLabel =
    state.status === 'finished'
      ? t('ringLabelFinished', { phase })
      : t('ringLabel', {
          phase,
          minutes: t('duration.minutes', { count: minutes }),
          seconds: t('duration.seconds', { count: seconds }),
        });

  return (
    <ProgressRing
      progress={totalMs > 0 ? 1 - remainingMs / totalMs : 0}
      size={size}
      strokeWidth={strokeWidth}
      color={color}
      accessibilityLabel={accessibilityLabel}
    >
      {/* key=faz: faz değişince içerik yeniden bağlanır ve kısa bir geçişle belirir (ilk açılışta da oynar). */}
      <Animated.View
        key={state.phase}
        entering={reduceMotion ? undefined : FadeIn.duration(PHASE_FADE_MS)}
        style={styles.content}
      >
        <Text
          testID="timer-remaining"
          variant="timer"
          numberOfLines={1}
          adjustsFontSizeToFit
          // Rakamlar eş genişlikte: saniye değişirken metin sağa sola oynamaz.
          style={[styles.time, { maxWidth: size - 2 * (strokeWidth + spacing.lg) }]}
        >
          {pad(minutes)}:{pad(seconds)}
        </Text>
        <Text variant="label" color={color}>
          {phase}
        </Text>
      </Animated.View>
    </ProgressRing>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center' },
  time: { fontVariant: ['tabular-nums'], textAlign: 'center' },
});
