import type { PoiKind } from '@redirect/shared';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { poiKindMeta } from '@/components/map';
import { colors, hitSlop, radius, spacing, typography } from '@/theme';

type Props = { kinds: PoiKind[]; selected: PoiKind[]; onToggle: (kind: PoiKind) => void };

/** Toggle chips for poi kinds; none selected = show all. */
export function KindFilter({ kinds, selected, onToggle }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      {kinds.map((kind) => {
        const on = selected.includes(kind);
        const meta = poiKindMeta[kind];
        return (
          <Pressable
            key={kind}
            onPress={() => onToggle(kind)}
            hitSlop={hitSlop}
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
  // ScrollView defaults to flexGrow 1: keep the row at its natural height so the map gets the rest.
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    height: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
