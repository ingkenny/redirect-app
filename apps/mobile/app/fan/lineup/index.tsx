import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { router } from 'expo-router';
import { ParticleField } from '../../../src/components/ParticleField';
import { StaggerItem } from '../../../src/components/StaggerItem';
import { useCollapsingHeader } from '../../../src/features/fan/hooks/useCollapsingHeader';
import { EmptyState } from '../../../src/components/EmptyState';
import { Overline } from '../../../src/components/Overline';
import { StageTag } from '../../../src/components/StageTag';
import { DemoControlsSheet } from '../../../src/features/fan/components/DemoControlsSheet';
import { isMockMode } from '../../../src/lib/api';
import { DayTabs } from '../../../src/features/fan/components/DayTabs';
import { FanHeader } from '../../../src/features/fan/components/FanHeader';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { NowPlaying } from '../../../src/features/fan/components/NowPlaying';
import { PerformanceCard } from '../../../src/features/fan/components/PerformanceCard';
import { StageFilter } from '../../../src/features/fan/components/StageFilter';
import { defaultDay, lineupDays } from '../../../src/features/fan/days';
import { useFavorites } from '../../../src/features/fan/hooks/useFavorites';
import { festivalDay, useLineup } from '../../../src/features/fan/hooks/useLineup';
import { useNow } from '../../../src/features/fan/hooks/useNow';
import { colors, spacing } from '../../../src/theme';

const openArtist = (artistId: string) => router.push({ pathname: '/fan/lineup/[artistId]', params: { artistId } });

export default function LineupScreen() {
  const { data, isLoading, error, refetch } = useLineup();
  const { isFavorite, toggle } = useFavorites();
  const now = useNow();
  const [day, setDay] = useState<string | null>(null);
  const [stageId, setStageId] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const header = useCollapsingHeader();

  const days = useMemo(() => lineupDays(data?.performances ?? []), [data]);
  const selectedDay = day ?? defaultDay(days, now);

  const groups = useMemo(() => {
    if (!data) return [];
    const sets = data.performances.filter((p) => festivalDay(p.starts_at) === selectedDay);
    return data.stages
      .filter((s) => stageId === null || s.id === stageId)
      .map((stage) => ({ stage, sets: sets.filter((p) => p.stage_poi_id === stage.id) }))
      .filter((g) => g.sets.length > 0);
  }, [data, selectedDay, stageId]);

  return (
    <View style={styles.root}>
      <ParticleField scrollY={header.scrollY} />
      <FanHeader title="Lineup" onTitleLongPress={isMockMode ? () => setDemoOpen(true) : undefined} collapse={header} />
      {isMockMode ? <DemoControlsSheet visible={demoOpen} onClose={() => setDemoOpen(false)} /> : null}
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <Animated.ScrollView onScroll={header.scrollHandler} scrollEventThrottle={16} contentContainerStyle={styles.content}>
          <Overline style={styles.section}>Now playing</Overline>
          <NowPlaying stages={data.stages} performances={data.performances} artistsById={data.artistsById} now={now} onPressArtist={openArtist} />

          <View style={styles.pad}>
            <DayTabs days={days} value={selectedDay} onChange={setDay} />
          </View>
          <StageFilter stages={data.stages} value={stageId} onChange={setStageId} />

          {groups.length === 0 ? (
            <EmptyState emoji="🎧" title="No sets here" message="Nothing scheduled for this stage on this day." />
          ) : (
            groups.map(({ stage, sets }, gi) => (
              <View key={stage.id} style={styles.group}>
                <StageTag name={stage.name} />
                {sets.map((p, si) => (
                  <StaggerItem key={p.id} index={groups.slice(0, gi).reduce((a, g) => a + g.sets.length, 0) + si}>
                  <PerformanceCard
                    performance={p}
                    artist={data.artistsById[p.artist_id]}
                    now={now}
                    isFavorite={isFavorite(p.id)}
                    onToggleFavorite={() => toggle(p.id)}
                    onPress={() => openArtist(p.artist_id)}
                  />
                  </StaggerItem>
                ))}
              </View>
            ))
          )}
        </Animated.ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 120, gap: spacing.md },
  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  pad: { paddingHorizontal: spacing.lg },
  group: { paddingHorizontal: spacing.lg, gap: spacing.sm, marginTop: spacing.md },
});
