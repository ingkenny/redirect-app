import { Fragment, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { formatTime, overlaps, withDelay, type Performance } from '@redirect/shared';
import { EmptyState } from '../../src/components/EmptyState';
import { Overline } from '../../src/components/Overline';
import { ClashWarning } from '../../src/features/fan/components/ClashWarning';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { LoadState } from '../../src/features/fan/components/LoadState';
import { PerformanceCard } from '../../src/features/fan/components/PerformanceCard';
import { lineupDays } from '../../src/features/fan/days';
import { useFavorites } from '../../src/features/fan/hooks/useFavorites';
import { festivalDay, useLineup } from '../../src/features/fan/hooks/useLineup';
import { useNow } from '../../src/features/fan/hooks/useNow';
import { colors, spacing } from '../../src/theme';

const ms = (iso: string) => new Date(iso).getTime();

export default function MyScheduleScreen() {
  const { data, isLoading, error, refetch } = useLineup();
  const { ids, isLoaded, isFavorite, toggle } = useFavorites();
  const now = useNow();

  const days = useMemo(() => {
    if (!data) return [];
    const favs = data.performances
      .filter((p) => ids.has(p.id))
      .sort((a, b) => withDelay(a).starts_at.localeCompare(withDelay(b).starts_at));
    return lineupDays(data.performances)
      .map((day) => ({ day, sets: favs.filter((p) => festivalDay(p.starts_at) === day.key) }))
      .filter((d) => d.sets.length > 0);
  }, [data, ids]);

  const artistName = (p: Performance) => data?.artistsById[p.artist_id]?.name ?? 'TBA';

  /** Earlier favorites of the same day that overlap `p`, with the overlapping window. */
  const clashesBefore = (sets: Performance[], i: number) => {
    const cur = withDelay(sets[i]!);
    return sets.slice(0, i).flatMap((prev) => {
      const other = withDelay(prev);
      if (!overlaps(cur, other)) return [];
      const from = new Date(Math.max(ms(cur.starts_at), ms(other.starts_at))).toISOString();
      const to = new Date(Math.min(ms(cur.ends_at), ms(other.ends_at))).toISOString();
      return [{ names: [artistName(prev), artistName(sets[i]!)], overlap: `${formatTime(from)}–${formatTime(to)}` }];
    });
  };

  return (
    <View style={styles.root}>
      <FanHeader title="My schedule" />
      {!data || !isLoaded ? (
        <LoadState isLoading={isLoading || !isLoaded} error={error} onRetry={refetch} />
      ) : days.length === 0 ? (
        <EmptyState
          emoji="⭐"
          title="No favorites yet"
          message="Star sets in the lineup and they show up here, with a warning when two clash."
          actionLabel="Browse the lineup"
          onAction={() => router.push('/(fan)/lineup')}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {days.map(({ day, sets }) => (
            <View key={day.key} style={styles.day}>
              <Overline>{`${day.label} · ${day.sublabel ?? ''}`}</Overline>
              {sets.map((p, i) => (
                <Fragment key={p.id}>
                  {clashesBefore(sets, i).map((c) => (
                    <ClashWarning key={c.names.join('|')} names={c.names} overlap={c.overlap} />
                  ))}
                  <PerformanceCard
                    performance={p}
                    artist={data.artistsById[p.artist_id]}
                    stageName={data.stagesById[p.stage_poi_id]?.name}
                    now={now}
                    isFavorite={isFavorite(p.id)}
                    onToggleFavorite={() => toggle(p.id)}
                    onPress={() => router.push({ pathname: '/(fan)/lineup/[artistId]', params: { artistId: p.artist_id } })}
                  />
                </Fragment>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.xl },
  day: { gap: spacing.sm },
});
