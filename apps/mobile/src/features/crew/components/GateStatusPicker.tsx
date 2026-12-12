import type { QueueLevel } from '@redirect/shared';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';

const LEVELS: { level: QueueLevel; label: string; color: string }[] = [
  { level: 'low', label: 'FREE', color: colors.success },
  { level: 'medium', label: 'BUSY', color: colors.warning },
  { level: 'high', label: 'PACKED', color: colors.critical },
];

type Props = { value: QueueLevel; onChange: (level: QueueLevel) => void; disabled?: boolean };

/** Three huge buttons, usable with one thumb in the dark. */
export function GateStatusPicker({ value, onChange, disabled }: Props) {
  return (
    <View style={styles.col}>
      {LEVELS.map(({ level, label, color }) => {
        const on = level === value;
        return (
          <Pressable
            key={level}
            disabled={disabled}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
              onChange(level);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled }}
            accessibilityLabel={`Queue ${label.toLowerCase()}`}
            style={({ pressed }) => [
              styles.button,
              { borderColor: color, backgroundColor: on ? color : 'transparent', opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[typography.display, styles.label, { color: on ? colors.bg : color }]}>
              {on ? '● ' : ''}
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  col: { gap: spacing.md },
  button: { minHeight: 96, borderWidth: 3, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 40, lineHeight: 48 },
});
