import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { VenueMap } from '@/components/map';
import { colors, radius, spacing } from '@/theme';
import { useVenueData } from '../hooks/useVenueData';

type Props = { highlightPoiId: string | null; height?: number };

/** Small venue map with one poi highlighted (the shift post or a task location). */
export function PostMap({ highlightPoiId, height = 220 }: Props) {
  const { pois, zones, isLoading, isError, refetch } = useVenueData();

  return (
    <View style={[styles.frame, { height }]}>
      {isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : isError ? (
        <Button title="Map unavailable · retry" variant="ghost" onPress={refetch} />
      ) : (
        <VenueMap
          pois={pois}
          zones={zones}
          highlightPoiId={highlightPoiId ?? undefined}
          style={styles.map}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.xs,
  },
  map: { alignSelf: 'stretch', flex: 1 },
});
