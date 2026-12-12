import type { ReactNode } from 'react';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

const MAX = 8;

/** Staggered FadeInDown on first mount, for the first 8 rows only. */
export function StaggerItem({ index, children }: { index: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  if (reduced || index >= MAX) return <>{children}</>;
  return <Animated.View entering={FadeInDown.delay(index * 70).duration(380)}>{children}</Animated.View>;
}
