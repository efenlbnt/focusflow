import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '../theme';

export type ConfettiBurstProps = {
  /** Her artışta patlama bir kez oynar; 0 iken oynamaz. */
  trigger: number;
  color: string;
};

const DOT_COUNT = 8;
const DURATION_MS = 400;

function Dot({
  index,
  progress,
  color,
  size,
  distance,
}: {
  index: number;
  progress: SharedValue<number>;
  color: string;
  size: number;
  distance: number;
}) {
  const angle = (index / DOT_COUNT) * 2 * Math.PI;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: Math.cos(angle) * distance * progress.value },
      { translateY: Math.sin(angle) * distance * progress.value },
      { scale: 1 - 0.5 * progress.value },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        style,
      ]}
    />
  );
}

/** Merkezden dışa yayılıp solan küçük noktalar; ebeveynin ortasına yerleşir, dokunuşu engellemez. */
export function ConfettiBurst({ trigger, color }: ConfettiBurstProps) {
  const { spacing } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(1);
  const [visible, setVisible] = useState(false);
  const [seenTrigger, setSeenTrigger] = useState(trigger);

  // Tetik artınca noktalar render sırasında açılır (efekt içinde setState gerekmez).
  if (trigger !== seenTrigger) {
    setSeenTrigger(trigger);
    if (trigger !== 0 && !reduceMotion) setVisible(true);
  }

  useEffect(() => {
    if (trigger === 0 || reduceMotion) return;
    progress.set(0);
    progress.set(
      withTiming(1, { duration: DURATION_MS, easing: Easing.out(Easing.quad) }, (finished) => {
        if (finished) runOnJS(setVisible)(false);
      }),
    );
  }, [trigger, reduceMotion, progress]);

  if (!visible) return null;

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.center]}
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: DOT_COUNT }, (_, index) => (
        <Dot
          key={index}
          index={index}
          progress={progress}
          color={color}
          size={spacing.sm}
          distance={spacing.xl}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute' },
});
