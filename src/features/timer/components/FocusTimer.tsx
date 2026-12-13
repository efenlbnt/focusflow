import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { TagPicker } from '@/features/tags/components/TagPicker';
import { useTheme } from '@/ui';

import { useTimerStore } from '../timerStore';
import { useFinishHaptic } from '../useFinishHaptic';
import { useTimerTick } from '../useTimerTick';
import { PhaseDots } from './PhaseDots';
import { TimerControls } from './TimerControls';
import { TimerRing } from './TimerRing';

// Halka ekran genişliğine sığar; kısa ekranlarda (iPhone SE) yüksekliğe göre de sınırlanır.
const RING_MAX_SIZE = 320;
const RING_MAX_HEIGHT_RATIO = 0.4;

export function FocusTimer() {
  const { spacing } = useTheme();
  const { width, height } = useWindowDimensions();
  const state = useTimerStore((store) => store.state);
  const longBreakInterval = useTimerStore((store) => store.config.longBreakInterval);
  const now = useTimerTick();
  useFinishHaptic(state.status);

  const ringSize = Math.min(RING_MAX_SIZE, width - 2 * spacing.xxl, height * RING_MAX_HEIGHT_RATIO);

  return (
    <View style={[styles.container, { paddingVertical: spacing.lg, gap: spacing.lg }]}>
      {/* Etiket yalnızca odak oturumlarına yazılır; molada seçici pasiftir. */}
      <TagPicker disabled={state.phase !== 'focus'} />
      <View style={[styles.center, { gap: spacing.xl }]}>
        <TimerRing state={state} now={now} size={ringSize} />
        <PhaseDots
          completedFocusCount={state.completedFocusCount}
          longBreakInterval={longBreakInterval}
          isLongBreak={state.phase === 'longBreak'}
        />
      </View>
      <TimerControls status={state.status} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
