import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, hitSlop, radius, spacing, typography, withAlpha } from '../../../theme';

export type FilterChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  color?: string;
};

/** Pill toggle used by StageFilter and the map filters. */
export function FilterChip({ label, active, onPress, color = colors.accent }: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active ? { backgroundColor: withAlpha(color, 0.22), borderColor: color } : null,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[typography.label, { color: active ? colors.text : colors.textMuted }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.75 },
});
