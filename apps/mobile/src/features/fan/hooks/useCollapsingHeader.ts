import {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { spacing } from '../../../theme';

const RANGE = 70; // px of scroll over which the header collapses

/** Scroll-driven collapsing FanHeader. UI thread only. Pass scrollHandler as onScroll of an Animated list; scrollY feeds ParticleField. */
export function useCollapsingHeader() {
  const reduced = useReducedMotion();
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const progress = useDerivedValue(() => (reduced ? 0 : interpolate(scrollY.value, [0, RANGE], [0, 1], Extrapolation.CLAMP)));
  const headerStyle = useAnimatedStyle(() => ({
    paddingBottom: interpolate(progress.value, [0, 1], [spacing.md, spacing.xs]),
    paddingTop: interpolate(progress.value, [0, 1], [spacing.sm, spacing.xs]),
  }));
  const titleStyle = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(progress.value, [0, 1], [1, 0.78]) }] }));
  const overlineStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    height: interpolate(progress.value, [0, 1], [18, 0]),
  }));
  return { scrollY, scrollHandler, headerStyle, titleStyle, overlineStyle };
}

export type CollapsingHeader = ReturnType<typeof useCollapsingHeader>;
