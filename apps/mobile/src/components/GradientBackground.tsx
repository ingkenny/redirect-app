import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../theme';

export type GradientVariant = 'night' | 'sunset';

export type GradientBackgroundProps = {
  variant?: GradientVariant;
  /** Fill the parent absolutely (behind content). Default false = normal block. */
  fill?: boolean;
  /** 'vertical' (top -> bottom) or 'diagonal' (top-left -> bottom-right). */
  direction?: 'vertical' | 'diagonal';
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function GradientBackground({
  variant = 'night',
  fill = false,
  direction = 'vertical',
  children,
  style,
}: GradientBackgroundProps) {
  const end = direction === 'diagonal' ? { x: 1, y: 1 } : { x: 0, y: 1 };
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
