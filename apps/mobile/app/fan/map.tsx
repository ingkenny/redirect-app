import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { formatTime, withDelay, type Point, type PoiKind, type QueueLevel, type Zone } from '@redirect/shared';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Overline } from '../../src/components/Overline';
import { QueueMeter } from '../../src/components/QueueMeter';
import { StageTag } from '../../src/components/StageTag';
import { VenueMap, poiKindMeta, type Poi } from '../../src/components/map';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { FilterChip } from '../../src/features/fan/components/FilterChip';
import { LoadState } from '../../src/features/fan/components/LoadState';
import { setState, useLineup } from '../../src/features/fan/hooks/useLineup';
import { useNow } from '../../src/features/fan/hooks/useNow';
import { useVenue } from '../../src/features/fan/hooks/useVenue';
import { useZoneCrowd } from '../../src/features/fan/hooks/useZoneCrowd';
import { colors, hitSlop, minTouch, queueColor, spacing, typography, withAlpha } from '../../src/theme';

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

const CROWD_LABEL: Record<QueueLevel, string> = { low: 'Chill', medium: 'Busy', high: 'Packed' };

function inPolygon(pt: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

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

  const [crowdOn, setCrowdOn] = useState(true);
  const [selectedZoneId, setSelectedZoneId] = useState<string>();
  const crowd = useZoneCrowd();
  const crowdByZone = useMemo(() => new Map((crowd.data ?? []).map((c) => [c.zone_id, c.level])), [crowd.data]);
  const zoneColors = useMemo(() => {
    if (!crowdOn) return undefined;
    const out: Record<string, string> = {};
    crowdByZone.forEach((level, id) => (out[id] = queueColor[level]));
    return out;
  }, [crowdOn, crowdByZone]);

  const selected = venue.data?.pois.find((p) => p.id === selectedId);
  const zoneId = selected ? selected.zone_id ?? undefined : selectedZoneId;
  const sheetZone = crowdOn ? venue.data?.zones.find((z) => z.id === zoneId) : undefined;
  const sheetLevel = sheetZone ? crowdByZone.get(sheetZone.id) : undefined;

  const handleMapPress = (pt: Point) => {
    setSelectedId(undefined);
    const hit = crowdOn ? venue.data?.zones.find((z) => crowdByZone.has(z.id) && inPolygon(pt, z.polygon)) : undefined;
    setSelectedZoneId(hit?.id);
  };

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
        <FilterChip label="Crowd" active={crowdOn} color={colors.warning} onPress={() => setCrowdOn((v) => !v)} />
      </ScrollView>
      {crowdOn ? (
        <View style={styles.legend}>
          {(['low', 'medium', 'high'] as QueueLevel[]).map((l) => (
            <View key={l} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: withAlpha(queueColor[l], 0.8) }]} />
              <Text style={[typography.caption, { color: colors.textMuted }]}>{CROWD_LABEL[l]}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.exitRow}>
        <Button title="🚪 Fastest exit" variant="secondary" onPress={() => router.push('/fan/leaving')} />
      </View>

      {!venue.data ? (
        <LoadState isLoading={venue.isLoading} error={venue.error} onRetry={venue.refetch} />
      ) : (
        <>
          <VenueMap
            pois={venue.data.pois}
            zones={venue.data.zones}
            zoneColors={zoneColors}
            filterKinds={filter.kinds}
            highlightPoiId={selected?.id}
            onPoiPress={(p) => {
              setSelectedId(p.id);
              setSelectedZoneId(undefined);
            }}
            onMapPress={handleMapPress}
          />
          {selected ? (
            <PoiSheet poi={selected} zone={sheetZone} level={sheetLevel} onClose={() => setSelectedId(undefined)} />
          ) : sheetZone && sheetLevel ? (
            <ZoneSheet zone={sheetZone} level={sheetLevel} onClose={() => setSelectedZoneId(undefined)} />
          ) : null}
        </>
      )}
    </View>
  );
}

function ZoneSheet({ zone, level, onClose }: { zone: Zone; level: QueueLevel; onClose: () => void }) {
  return (
    <View style={styles.sheet}>
      <Card>
        <View style={styles.sheetTop}>
          <Overline color={queueColor[level]}>Crowd level</Overline>
          <Pressable onPress={onClose} hitSlop={hitSlop} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
            <Text style={[typography.heading, { color: colors.textMuted }]}>✕</Text>
          </Pressable>
        </View>
        <Text style={[typography.title, { color: colors.text }]}>{zone.name}</Text>
        <View style={styles.zoneMeter}>
          <QueueMeter level={level} size="lg" />
          <Text style={[typography.heading, { color: queueColor[level] }]}>{CROWD_LABEL[level]}</Text>
        </View>
      </Card>
    </View>
  );
}

function PoiSheet({ poi, zone, level, onClose }: { poi: Poi; zone?: Zone; level?: QueueLevel; onClose: () => void }) {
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
        {zone && level ? (
          <View style={styles.zoneMeter}>
            <QueueMeter level={level} />
            <Text style={[typography.caption, { color: colors.textMuted }]}>{`${zone.name}: ${CROWD_LABEL[level]}`}</Text>
          </View>
        ) : null}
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
  legend: { flexDirection: 'row', gap: spacing.lg, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  zoneMeter: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  exitRow: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, alignItems: 'flex-start' },
  noGrow: { flexGrow: 0 },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  sheet: { padding: spacing.lg, paddingBottom: spacing.lg + 64 },
  sheetTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  close: { width: minTouch, height: minTouch, alignItems: 'flex-end', justifyContent: 'center', marginVertical: -spacing.md },
  desc: { color: colors.textMuted, marginTop: spacing.sm },
  now: { marginTop: spacing.md, gap: spacing.xs },
  nowRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
