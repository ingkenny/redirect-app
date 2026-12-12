import { INCIDENT_CATEGORIES, type IncidentCategory } from '@redirect/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, minTouch, radius, spacing, typography } from '@/theme';
import { CATEGORY_LABELS } from '../utils/incident';

type Props = { value: IncidentCategory | null; onChange: (c: IncidentCategory) => void; error?: string };

/** Chips for the incident category. */
export function CategoryPicker({ value, onChange, error }: Props) {
  return (
    <View style={styles.wrapper}>
      <Text style={[typography.label, styles.label]}>Category</Text>
      <View style={styles.row}>
        {INCIDENT_CATEGORIES.map((c) => {
          const selected = c === value;
          const { label, emoji } = CATEGORY_LABELS[c];
          return (
            <Pressable
              key={c}
              onPress={() => onChange(c)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[typography.bodyStrong, { color: selected ? colors.onAccent : colors.text }]}>
                {emoji} {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={[typography.caption, styles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { color: colors.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  error: { color: colors.critical },
});
