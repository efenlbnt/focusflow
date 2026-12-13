import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme, type ColorToken } from '../theme';

export type ProgressRingProps = {
  /** 0–1 arası; aralık dışı değerler sınıra çekilir. */
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: ColorToken;
  /** Ekran okuyucu etiketi; çağıran i18n metnini verir. */
  accessibilityLabel?: string;
  /** Halkanın ortasında gösterilir. */
  children?: ReactNode;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const ANIMATION_DURATION_MS = 300;

export function ProgressRing({
  progress,
  size = 240,
  strokeWidth = 12,
  color = 'primary',
  accessibilityLabel,
  children,
}: ProgressRingProps) {
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));
  const center = size / 2;
  const ringRadius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * ringRadius;

  const animatedProgress = useSharedValue(clamped);

  useEffect(() => {
    animatedProgress.set(withTiming(clamped, { duration: ANIMATION_DURATION_MS }));
  }, [animatedProgress, clamped]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedProgress.get()),
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.container, { width: size, height: size }]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={center}
          cy={center}
          r={ringRadius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={ringRadius}
          stroke={colors[color]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          fill="none"
          // İlerleme saat 12 yönünden başlasın.
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
});
