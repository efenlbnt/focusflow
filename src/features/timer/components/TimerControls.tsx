import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton, useTheme } from '@/ui';

import type { TimerStatus } from '../timerMachine';
import { useTimerStore } from '../timerStore';

export type TimerControlsProps = {
  status: TimerStatus;
};

export function TimerControls({ status }: TimerControlsProps) {
  const { t } = useTranslation('timer');
  const { spacing } = useTheme();
  const start = useTimerStore((store) => store.start);
  const pause = useTimerStore((store) => store.pause);
  const resume = useTimerStore((store) => store.resume);
  const skip = useTimerStore((store) => store.skip);
  const reset = useTimerStore((store) => store.reset);

  const canReset = status === 'running' || status === 'paused';

  return (
    <View style={[styles.row, { gap: spacing.lg }]}>
      <IconButton
        name="refresh"
        accessibilityLabel={t('actions.reset')}
        color="textMuted"
        disabled={!canReset}
        onPress={reset}
      />
      {/* Ana düğme durumlar arasında genişlik değiştirmesin. */}
      <View style={{ minWidth: spacing.xxxl * 3 }}>
        {status === 'idle' ? (
          <Button title={t('actions.start')} icon="play" onPress={start} />
        ) : status === 'running' ? (
          <Button title={t('actions.pause')} icon="pause" variant="secondary" onPress={pause} />
        ) : status === 'paused' ? (
          <Button title={t('actions.resume')} icon="play" onPress={resume} />
        ) : (
          <Button title={t('actions.nextPhase')} icon="arrow-forward" onPress={skip} />
        )}
      </View>
      <IconButton
        name="play-skip-forward"
        accessibilityLabel={t('actions.skip')}
        color="textMuted"
        onPress={skip}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
