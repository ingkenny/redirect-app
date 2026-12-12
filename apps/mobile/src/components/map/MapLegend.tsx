import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import { MapPin } from './MapPin';
import { poiKindMeta } from './poiKinds';
import { resolveZoneColor } from './ZoneOverlay';
import type { PoiKind, Zone } from './types';

export type MapLegendProps = {
  kinds: PoiKind[];
  zones?: Zone[];
  zoneColors?: Record<string, string>;
  style?: StyleProp<ViewStyle>;
};

export function MapLegend({ kinds, zones, zoneColors, style }: MapLegendProps) {
  const uniqueKinds = Array.from(new Set(kinds));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroll, style]}
      contentContainerStyle={styles.row}
      accessibilityLabel="Map legend"
    >
      {uniqueKinds.map((kind) => (
        <View key={kind} style={styles.item}>
          <MapPin kind={kind} size={22} />
          <Text style={[typography.caption, styles.label]}>{poiKindMeta[kind].label}</Text>
        </View>
      ))}
      {zones?.map((zone, i) => (
        <View key={zone.id} style={styles.item}>
          <View style={[styles.swatch, { borderColor: resolveZoneColor(zone, i, zoneColors) }]} />
          <Text style={[typography.caption, styles.label]}>{zone.name}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: { color: colors.textMuted },
  swatch: { width: 18, height: 18, borderRadius: 4, borderWidth: 2, marginLeft: 2 },
});
