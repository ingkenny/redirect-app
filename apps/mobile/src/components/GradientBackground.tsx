import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../theme';

export type GradientVariant = 'night' | 'sunset';

export type GradientBackgroundProps = {
  variant?: GradientVariant;
  /** Fill the parent absolutely (behind content). Default false = normal block. */
  fill?: boolean;
  /** 'vertical' (top -> bottom) or 'diagonal' (top-left -> bottom-right). */
  direction?: 'vertical' | 'diagonal';
  /** Slowly drifts the gradient (second layer cross-fading, 15 s loop). Off when reduced motion is on. */
  animated?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function GradientBackground({
  variant = 'night',
  fill = false,
  direction = 'vertical',
  animated = false,
  children,
  style,
}: GradientBackgroundProps) {
  const reduced = useReducedMotion();
  const phase = useSharedValue(0);
  const drift = animated && !reduced;
  useEffect(() => {
    if (!drift) return;
    phase.value = withRepeat(withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [drift, phase]);
  const layerStyle = useAnimatedStyle(() => ({ opacity: phase.value }));
  const end = direction === 'diagonal' ? { x: 1, y: 1 } : { x: 0, y: 1 };
  if (drift) {
    const base = gradients[variant];
    const alt = [...base].reverse() as unknown as [string, string, ...string[]];
    return (
      <View style={[fill && StyleSheet.absoluteFill, { overflow: 'hidden' }, style]} pointerEvents={fill ? 'none' : 'auto'}>
        <LinearGradient colors={base} start={{ x: 0, y: 0 }} end={end} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, layerStyle]} pointerEvents="none">
          <LinearGradient colors={alt} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {children}
      </View>
    );
  }
  return (
    <LinearGradient
      colors={gradients[variant]}
      start={{ x: 0, y: 0 }}
      end={end}
      style={[fill && StyleSheet.absoluteFill, style]}
      pointerEvents={fill ? 'none' : 'auto'}
    >
      {children}
    </LinearGradient>
  );
}
