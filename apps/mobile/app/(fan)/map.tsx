import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '../../src/components/Badge';
import { Card } from '../../src/components/Card';
import { GradientBackground } from '../../src/components/GradientBackground';
import { Overline } from '../../src/components/Overline';
import { Screen } from '../../src/components/Screen';
import { StageTag } from '../../src/components/StageTag';
import { MapLegend, VenueMap, poiKindMeta, type Poi, type RelPoint } from '../../src/components/map';
import { mockPublicPois, mockZones } from '../../src/features/fan/mocks/venue';
import { colors, spacing, typography } from '../../src/theme';

// TEMP demo for step 2 (VenueMap) with the festival look. Full fan map (filters, bottom sheet, live data) is step 7.
export default function FanMapScreen() {
  const [selected, setSelected] = useState<Poi | undefined>();
  const [lastTap, setLastTap] = useState<RelPoint | undefined>();

  const stages = useMemo(() => mockPublicPois.filter((p) => p.kind === 'stage'), []);
  const kinds = useMemo(() => mockPublicPois.map((p) => p.kind).filter((k) => k !== 'stage'), []);

  return (
    <Screen padded={false} edges={[]}>
      <GradientBackground variant="night" style={styles.header}>
        <SafeAreaView style={styles.headerInner} edges={['top']}>
          <Overline>Echo Fields 2026</Overline>
          <Text style={[typography.title, { color: colors.text }]}>Festival map</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.noGrow} contentContainerStyle={styles.stageRow}>
            {stages.map((s) => (
              <StageTag key={s.id} name={s.name} size="sm" />
            ))}
          </ScrollView>
        </SafeAreaView>
      </GradientBackground>

      <MapLegend kinds={kinds} />

      <VenueMap
        pois={mockPublicPois}
        zones={mockZones}
        highlightPoiId={selected?.id}
        onPoiPress={(poi) => {
          setSelected(poi);
          setLastTap(undefined);
        }}
        onMapPress={(pt) => {
          setSelected(undefined);
          setLastTap(pt);
        }}
      />

      <View style={styles.footer}>
        {selected ? (
          <Card glow={selected.kind === 'stage'}>
            <Overline color={poiKindMeta[selected.kind].color}>{poiKindMeta[selected.kind].label}</Overline>
            {selected.kind === 'stage' ? (
              <StageTag name={selected.name} style={styles.selectedTag} />
            ) : (
              <Text style={[typography.heading, { color: colors.text }]}>{selected.name}</Text>
            )}
          </Card>
        ) : (
          <Card>
            <Text style={[typography.body, { color: colors.textMuted }]}>
              {lastTap
                ? `Tapped ${lastTap.x.toFixed(2)}, ${lastTap.y.toFixed(2)}`
                : 'Pinch to zoom, drag to move, tap a pin.'}
            </Text>
            <Badge label="Mock data" tone="info" dot style={styles.badge} />
          </Card>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: spacing.md },
  headerInner: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs },
  stageRow: { gap: spacing.md, paddingTop: spacing.sm, paddingRight: spacing.lg },
  noGrow: { flexGrow: 0 },
  footer: { padding: spacing.lg },
  selectedTag: { marginTop: spacing.xs },
  badge: { marginTop: spacing.sm },
});
