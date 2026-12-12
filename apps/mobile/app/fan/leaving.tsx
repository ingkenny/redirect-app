import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Animated from 'react-native-reanimated';
import { ParticleField } from '../../src/components/ParticleField';
import { useCollapsingHeader } from '../../src/features/fan/hooks/useCollapsingHeader';
import { walkMinutes, type Point } from '@redirect/shared';
import { Badge } from '../../src/components/Badge';
import { Pressable } from 'react-native';
import { Card } from '../../src/components/Card';
import { EmptyState } from '../../src/components/EmptyState';
import { Overline } from '../../src/components/Overline';
import { VenueMap } from '../../src/components/map/VenueMap';
import { ExitCard } from '../../src/features/fan/components/ExitCard';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { LoadState } from '../../src/features/fan/components/LoadState';
import { WhereAmIPicker, type WhereAmI } from '../../src/features/fan/components/WhereAmIPicker';
import { useRecommendedExit } from '../../src/features/fan/hooks/useRecommendedExit';
import { useVenue } from '../../src/features/fan/hooks/useVenue';
import { colors, radius, spacing, typography } from '../../src/theme';

// TEMP: static transport info until the shared info api has transport data (Robert).
const TRANSPORT = [
  { icon: '🚆', title: 'Train', text: 'Costinesti station, trains to Constanta every 30 min until 03:00.', poiKind: 'train' as const },
  { icon: '🚌', title: 'Night shuttle', text: 'Free shuttle to Mangalia + Eforie, every 15 min from the shuttle stop.', poiKind: 'shuttle' as const },
  { icon: '🚕', title: 'Taxi', text: 'Taxi rank at the car park drop-off loop (Exit B). Avg wait 10-20 min.', poiKind: null },
];

export default function LeavingScreen() {
  const header = useCollapsingHeader();
  const venue = useVenue();
  const [where, setWhere] = useState<WhereAmI | undefined>();
  const [mapPoint, setMapPoint] = useState<Point | undefined>();

  const stages = useMemo(() => venue.data?.pois.filter((p) => p.kind === 'stage') ?? [], [venue.data]);
  const from = useMemo<Point | undefined>(() => {
    if (where?.kind === 'stage') return stages.find((s) => s.id === where.poiId);
    if (where?.kind === 'map') return mapPoint;
    return undefined;
  }, [where, mapPoint, stages]);

  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const { ranked, best, isLoading, error, refetch } = useRecommendedExit(from, focused);
  const exitPois = useMemo(() => venue.data?.pois.filter((p) => p.kind === 'exit') ?? [], [venue.data]);
  const transportPois = useMemo(
    () => ({
      train: venue.data?.pois.find((p) => /train/i.test(p.name)),
      shuttle: venue.data?.pois.find((p) => /shuttle/i.test(p.name)),
    }),
    [venue.data],
  );
  const picking = where?.kind === 'map';

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/fan/map'));
  return (
    <View style={styles.root}>
      <ParticleField scrollY={header.scrollY} />
      <FanHeader left={<Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={[typography.title, { color: colors.text }]}>←</Text></Pressable>} title="Leaving" overline="Getting home" right={<Badge label="Live gates" tone="success" dot />} collapse={header} />
      {!venue.data ? (
        <LoadState isLoading={venue.isLoading} error={venue.error} onRetry={venue.refetch} />
      ) : (
        <Animated.ScrollView onScroll={header.scrollHandler} scrollEventThrottle={16} contentContainerStyle={styles.content}>
          <Overline>Where are you?</Overline>
          <WhereAmIPicker stages={stages} value={where} onChange={setWhere} />

          <View style={styles.map}>
            <VenueMap
              pois={venue.data.pois}
              zones={venue.data.zones}
              filterKinds={['exit', 'stage']}
              highlightPoiId={best?.poi.id ?? (where?.kind === 'stage' ? where.poiId : undefined)}
              onMapPress={picking ? setMapPoint : undefined}
            />
          </View>
          {picking && !mapPoint ? (
            <Text style={[typography.body, styles.hint]}>Tap the map where you are.</Text>
          ) : null}

          {!from ? (
            <EmptyState emoji="🚪" title="Find the fastest way out" message="Pick your stage or tap the map: we rank the exits by walk + queue." />
          ) : !ranked ? (
            <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
          ) : ranked.length === 0 ? (
            <EmptyState emoji="🚪" title="No exits found" />
          ) : (
            ranked.map((e) => <ExitCard key={e.poi.id} exit={e} best={e.poi.id === best?.poi.id} />)
          )}

          <Overline style={styles.section}>Getting home</Overline>
          <Card>
            {TRANSPORT.map((t, i) => {
              const target = t.poiKind ? transportPois[t.poiKind] : exitPois.find((p) => /car park/i.test(p.name));
              return (
                <View key={t.title} style={[styles.transport, i > 0 && styles.divider]}>
                  <Text style={styles.icon}>{t.icon}</Text>
                  <View style={styles.body}>
                    <Text style={[typography.heading, { color: colors.text }]}>{t.title}</Text>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>{t.text}</Text>
                    {from && target ? (
                      <Text style={[typography.caption, { color: colors.primary }]}>🚶 {walkMinutes(from, target)} min walk from you</Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </Card>
        </Animated.ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md },
  map: { height: 260, borderRadius: radius.lg, overflow: 'hidden' },
  hint: { color: colors.sea, textAlign: 'center' },
  section: { marginTop: spacing.md },
  transport: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  icon: { fontSize: 28 },
  body: { flex: 1, gap: 2 },
});
