import type { Poi, PoiKind } from '@redirect/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { poiKindMeta, VenueMap } from '@/components/map';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { KindFilter } from '@/features/crew/components/KindFilter';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { useCurrentShift } from '@/features/crew/hooks/useCurrentShift';
import { useVenueData } from '@/features/crew/hooks/useVenueData';
import { colors, radius, spacing, typography } from '@/theme';

const FILTER_KINDS: PoiKind[] = ['post', 'medic', 'exit', 'info', 'water'];

export default function CrewMapScreen() {
  const { pois, zones, isLoading, isError, refetch } = useVenueData();
  const myPostId = useCurrentShift().data?.post?.id;
  const [kinds, setKinds] = useState<PoiKind[]>([]);
  const [selected, setSelected] = useState<Poi | null>(null);

  if (isLoading) return <LoadingView label="Loading the map…" />;
  if (isError) return <ErrorView error={null} onRetry={refetch} title="Could not load the map" />;

  const toggle = (kind: PoiKind) =>
    setKinds((prev) => (prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]));

  return (
    <View style={styles.root}>
      <KindFilter kinds={FILTER_KINDS} selected={kinds} onToggle={toggle} />
      <View style={styles.mapFrame}>
        <VenueMap
          pois={pois}
          zones={zones}
          filterKinds={kinds}
          highlightPoiId={myPostId}
          onPoiPress={setSelected}
          onMapPress={() => setSelected(null)}
          style={styles.map}
        />
      </View>
      {selected ? (
        <Card>
          <Text style={[typography.caption, { color: poiKindMeta[selected.kind].color }]}>
            {poiKindMeta[selected.kind].glyph} {poiKindMeta[selected.kind].label}
            {selected.id === myPostId ? ' · your post' : ''}
          </Text>
          <Text style={[typography.heading, styles.text]}>{selected.name}</Text>
          {selected.description ? <Text style={[typography.body, styles.muted]}>{selected.description}</Text> : null}
          <Button title="Close" variant="ghost" onPress={() => setSelected(null)} />
        </Card>
      ) : (
        <Text style={[typography.caption, styles.muted]}>
          {myPostId ? 'Your post is highlighted. ' : ''}Tap a pin for details.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, gap: spacing.sm },
  mapFrame: { flex: 1, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  map: { flex: 1 },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
});
