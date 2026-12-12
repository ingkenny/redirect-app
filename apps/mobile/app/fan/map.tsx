import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { formatTime, withDelay, type PoiKind } from '@redirect/shared';
import { Badge } from '../../src/components/Badge';
import { Card } from '../../src/components/Card';
import { Overline } from '../../src/components/Overline';
import { StageTag } from '../../src/components/StageTag';
import { VenueMap, poiKindMeta, type Poi } from '../../src/components/map';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { FilterChip } from '../../src/features/fan/components/FilterChip';
import { LoadState } from '../../src/features/fan/components/LoadState';
import { setState, useLineup } from '../../src/features/fan/hooks/useLineup';
import { useNow } from '../../src/features/fan/hooks/useNow';
import { useVenue } from '../../src/features/fan/hooks/useVenue';
import { colors, hitSlop, minTouch, spacing, typography } from '../../src/theme';

type Filter = { key: string; label: string; kinds: PoiKind[] };

const FILTERS: Filter[] = [
  { key: 'all', label: 'All', kinds: [] },
  { key: 'stage', label: 'Stages', kinds: ['stage'] },
  { key: 'food', label: 'Food', kinds: ['food'] },
  { key: 'wc', label: 'WC', kinds: ['wc'] },
  { key: 'water', label: 'Water', kinds: ['water'] },
  { key: 'medic', label: 'First aid', kinds: ['medic'] },
  { key: 'activation', label: 'Activations', kinds: ['activation'] },
  { key: 'exit', label: 'Exits', kinds: ['exit'] },
];

export default function FanMapScreen() {
  const { poi: poiParam } = useLocalSearchParams<{ poi?: string }>();
  const venue = useVenue();
  const [filter, setFilter] = useState<Filter>(FILTERS[0]!);
  const [selectedId, setSelectedId] = useState<string | undefined>(poiParam);

  // Coming from "Show on map": select that POI and show everything.
  useEffect(() => {
    if (poiParam) {
      setSelectedId(poiParam);
      setFilter(FILTERS[0]!);
    }
  }, [poiParam]);

  const selected = venue.data?.pois.find((p) => p.id === selectedId);

  return (
    <View style={styles.root}>
      <FanHeader title="Festival map" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.noGrow} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => (
          <FilterChip
            key={f.key}
            label={f.label}
            active={filter.key === f.key}
            color={f.kinds[0] ? poiKindMeta[f.kinds[0]].color : colors.accent}
            onPress={() => setFilter(f)}
          />
        ))}
      </ScrollView>

      {!venue.data ? (
        <LoadState isLoading={venue.isLoading} error={venue.error} onRetry={venue.refetch} />
      ) : (
        <>
          <VenueMap
            pois={venue.data.pois}
            zones={venue.data.zones}
            filterKinds={filter.kinds}
            highlightPoiId={selected?.id}
            onPoiPress={(p) => setSelectedId(p.id)}
            onMapPress={() => setSelectedId(undefined)}
          />
          {selected ? <PoiSheet poi={selected} onClose={() => setSelectedId(undefined)} /> : null}
        </>
      )}
    </View>
  );
}

function PoiSheet({ poi, onClose }: { poi: Poi; onClose: () => void }) {
  const meta = poiKindMeta[poi.kind];
  return (
    <View style={styles.sheet}>
      <Card glow={poi.kind === 'stage'}>
        <View style={styles.sheetTop}>
          <Overline color={meta.color}>{`${meta.glyph}  ${meta.label}`}</Overline>
          <Pressable onPress={onClose} hitSlop={hitSlop} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
            <Text style={[typography.heading, { color: colors.textMuted }]}>✕</Text>
          </Pressable>
        </View>
        {poi.kind === 'stage' ? (
          <StageTag name={poi.name} />
        ) : (
          <Text style={[typography.title, { color: colors.text }]}>{poi.name}</Text>
        )}
        {poi.description ? <Text style={[typography.body, styles.desc]}>{poi.description}</Text> : null}
        {poi.kind === 'stage' ? <StageNow stageId={poi.id} /> : null}
      </Card>
    </View>
  );
}

/** What is playing now / next on a stage. */
function StageNow({ stageId }: { stageId: string }) {
  const { data } = useLineup();
  const now = useNow();
  const { live, next } = useMemo(() => {
    const sets = data?.performances.filter((p) => p.stage_poi_id === stageId) ?? [];
    return {
      live: sets.find((p) => setState(p, now) === 'live'),
      next: sets.find((p) => setState(p, now) === 'upcoming'),
    };
  }, [data, stageId, now]);
  if (!data) return null;
  const name = (artistId: string) => data.artistsById[artistId]?.name ?? 'TBA';
  return (
    <View style={styles.now}>
      {live ? (
        <View style={styles.nowRow}>
          <Badge label="Live now" tone="success" dot />
          <Text style={[typography.heading, { color: colors.primary }]} numberOfLines={1}>{name(live.artist_id)}</Text>
        </View>
      ) : (
        <Text style={[typography.body, { color: colors.textMuted }]}>Nothing on stage right now.</Text>
      )}
      {next ? (
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {`Next ${formatTime(withDelay(next).starts_at)} · ${name(next.artist_id)}${next.delay_min > 0 ? ` (+${next.delay_min} min)` : ''}`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  noGrow: { flexGrow: 0 },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  sheet: { padding: spacing.lg, paddingBottom: spacing.lg + 64 },
  sheetTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  close: { width: minTouch, height: minTouch, alignItems: 'flex-end', justifyContent: 'center', marginVertical: -spacing.md },
  desc: { color: colors.textMuted, marginTop: spacing.sm },
  now: { marginTop: spacing.md, gap: spacing.xs },
  nowRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
