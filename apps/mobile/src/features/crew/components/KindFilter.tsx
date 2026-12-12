import type { PoiKind } from '@redirect/shared';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { poiKindMeta } from '@/components/map';
import { colors, minTouch, radius, spacing, typography } from '@/theme';

type Props = { kinds: PoiKind[]; selected: PoiKind[]; onToggle: (kind: PoiKind) => void };

/** Toggle chips for poi kinds; none selected = show all. */
export function KindFilter({ kinds, selected, onToggle }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {kinds.map((kind) => {
        const on = selected.includes(kind);
        const meta = poiKindMeta[kind];
        return (
          <Pressable
            key={kind}
            onPress={() => onToggle(kind)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={[styles.chip, on && { backgroundColor: meta.color, borderColor: meta.color }]}
          >
            <Text style={[typography.bodyStrong, { color: on ? colors.bg : colors.text }]}>
              {meta.glyph} {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
