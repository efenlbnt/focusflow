import { FadeIn, FadeOut, LinearTransition, useReducedMotion } from 'react-native-reanimated';

const ENTER_MS = 200;
const EXIT_MS = 150;

/**
 * Liste satırları için ekleme/silme/sıralama layout animasyonları (UI thread).
 * Sistemde "Hareketi azalt" açıkken boş döner; satır bileşenine `{...props}` ile yayılır.
 */
export function useListMotion() {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return {};
  return {
    entering: FadeIn.duration(ENTER_MS),
    exiting: FadeOut.duration(EXIT_MS),
    layout: LinearTransition,
  };
}
