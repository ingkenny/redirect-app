import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';
import { StepButton } from './StepButton';

const STEP = 5;
const MAX = 180;

type Props = { value: number; onChange: (minutes: number) => void; disabled?: boolean };

/** Big − / + stepper for the wait in minutes (steps of 5). */
export function WaitStepper({ value, onChange, disabled }: Props) {
  const set = (next: number) => {
    const clamped = Math.min(MAX, Math.max(0, next));
    if (clamped === value) return;
    void Haptics.selectionAsync().catch(() => undefined);
    onChange(clamped);
  };
  return (
    <View style={styles.row}>
      <StepButton label="−" a11y="Less wait" onPress={() => set(value - STEP)} disabled={disabled || value <= 0} />
      <View style={styles.value} accessibilityLabel={`Wait ${value} minutes`}>
        <Text style={[typography.display, styles.number]}>{value}</Text>
        <Text style={[typography.caption, styles.unit]}>min wait</Text>
      </View>
      <StepButton label="+" a11y="More wait" onPress={() => set(value + STEP)} disabled={disabled || value >= MAX} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  value: { flex: 1, alignItems: 'center' },
  number: { color: colors.text, fontSize: 56, lineHeight: 70 },
  unit: { color: colors.textMuted },
});
