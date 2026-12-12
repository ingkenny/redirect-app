import { EVENT_PHASES, setMockPhase } from '@redirect/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useEventPhase } from '@/lib/phase';
import { colors, radius, spacing, typography } from '@/theme';
import { crewPhase } from '../utils/crewTabs';

/** Mock mode only: switch the festival phase for demos without the dashboard. */
export function MockPhaseSwitcher() {
  const phase = crewPhase(useEventPhase());
  return (
    <View style={styles.wrap}>
      <Text style={[typography.caption, styles.label]}>Demo phase (mock)</Text>
      <View style={styles.row}>
        {EVENT_PHASES.filter((p) => p !== 'exit').map((p) => (
          <Pressable
            key={p}
            onPress={() => setMockPhase(p)}
            accessibilityRole="radio"
            accessibilityState={{ selected: p === phase }}
            style={[styles.chip, p === phase && styles.chipOn]}
          >
            <Text style={[typography.caption, { color: p === phase ? colors.bg : colors.textMuted }]}>{p}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  label: { color: colors.textDim },
  row: { flexDirection: 'row', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.yellow, borderColor: colors.yellow },
});
