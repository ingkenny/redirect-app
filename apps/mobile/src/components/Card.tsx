import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, spacing, toneColor, withAlpha, type Tone } from '../theme';

export type CardProps = {
  children: ReactNode;
  tone?: Tone;
  /** Sunset gradient border + soft magenta glow, e.g. for "live now". */
  glow?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const BORDER = 2;

export function Card({ children, tone, glow = false, onPress, style, accessibilityLabel }: CardProps) {
  const toneStyle = tone
    ? { borderColor: withAlpha(toneColor[tone], 0.6), backgroundColor: withAlpha(toneColor[tone], 0.08) }
    : undefined;

  const body = (pressed: boolean) =>
    glow ? (
      <LinearGradient
        colors={gradients.sunset}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.glowFrame, pressed && styles.pressed, style]}
      >
        {/* Solid inner surface: a translucent tone background would let the gradient bleed through. */}
        <View style={[styles.card, styles.glowInner]}>{children}</View>
      </LinearGradient>
    ) : (
      <View style={[styles.card, toneStyle, pressed && styles.pressed, style]}>{children}</View>
    );

  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        {({ pressed }) => body(pressed)}
      </Pressable>
    );
  }
  return body(false);
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  glowFrame: {
    borderRadius: radius.lg + BORDER,
    padding: BORDER,
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  glowInner: { borderWidth: 0 },
  pressed: { opacity: 0.8 },
});
