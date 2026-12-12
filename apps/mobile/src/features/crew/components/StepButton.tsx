import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, typography } from '@/theme';

type Props = { label: string; a11y: string; onPress: () => void; disabled?: boolean };

/** Large square button for steppers (88pt, easy to hit in the dark). */
export function StepButton({ label, a11y, onPress, disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.step, { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 }]}
    >
      <Text style={[typography.display, styles.stepLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  step: {
    width: 88,
    height: 88,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { color: colors.text, fontSize: 48, lineHeight: 60 },
});
