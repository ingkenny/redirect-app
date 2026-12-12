import { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { spacing } from '../../../theme';

const RANGE = 70; // px of scroll over which the header collapses

/** Scroll-driven collapsing FanHeader. All on the UI thread; no React re-renders. Pass scrollHandler as onScroll of an Animated list. */
export function useCollapsingHeader() {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const t = () => {
    'worklet';
    return interpolate(y.value, [0, RANGE], [0, 1], Extrapolation.CLAMP);
  };
  const headerStyle = useAnimatedStyle(() => {
    if (reduced) return {};
    const k = t();
    return { paddingBottom: spacing.md - k * (spacing.md - spacing.xs), paddingTop: spacing.sm - k * (spacing.sm - spacing.xs) };
  });
  const titleStyle = useAnimatedStyle(() => (reduced ? {} : { transform: [{ scale: 1 - t() * 0.22 }] }));
  const overlineStyle = useAnimatedStyle(() => {
    if (reduced) return {};
    const k = t();
    return { opacity: 1 - k, height: 18 * (1 - k) };
  });
  return { scrollHandler, headerStyle, titleStyle, overlineStyle };
}

export type CollapsingHeader = ReturnType<typeof useCollapsingHeader>;
