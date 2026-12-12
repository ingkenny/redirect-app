import { nearestPoi, type Point } from '@redirect/shared';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { VenueMap } from '@/components/map';
import { colors, radius, spacing, typography } from '@/theme';
import { useVenueData } from '../hooks/useVenueData';

type Props = { value: Point | null; onChange: (point: Point | null) => void };

/** Tap the venue map to set where the incident is (relative 0..1 coordinates). */
export function LocationPicker({ value, onChange }: Props) {
  const { pois, zones, isLoading, isError, refetch } = useVenueData();
  const near = value ? nearestPoi(value, pois) : null;

  return (
    <View style={styles.wrapper}>
      <Text style={[typography.label, styles.label]}>Location (tap the map)</Text>
      <View style={styles.frame}>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : isError ? (
          <Button title="Map unavailable · retry" variant="ghost" onPress={refetch} />
        ) : (
          <VenueMap
            pois={pois}
            zones={zones}
            onMapPress={onChange}
            marker={value ?? undefined}
            markerLabel={value ? 'Incident' : undefined}
            style={styles.map}
          />
        )}
      </View>
      <View style={styles.statusRow}>
        <Text style={[typography.body, styles.status]}>
          {value ? `📍 Set${near ? ` · near ${near.name}` : ''}` : 'No location set'}
        </Text>
        {value ? <Button title="Clear" variant="ghost" onPress={() => onChange(null)} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { color: colors.textMuted },
  frame: {
    height: 240,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  map: { alignSelf: 'stretch', flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  status: { color: colors.text, flexShrink: 1 },
});
