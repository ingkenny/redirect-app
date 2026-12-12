import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { router } from 'expo-router';
import { formatTime, overlaps, withDelay, type Performance } from '@redirect/shared';
import { ParticleField } from '../../src/components/ParticleField';
import { StaggerItem } from '../../src/components/StaggerItem';
import { useCollapsingHeader } from '../../src/features/fan/hooks/useCollapsingHeader';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { ShareSlideButton } from '../../src/components/stories/ShareSlideButton';
import { ScheduleStoryCard } from '../../src/features/fan/components/ScheduleStoryCard';
import { Overline } from '../../src/components/Overline';
import { ClashWarning } from '../../src/features/fan/components/ClashWarning';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { LoadState } from '../../src/features/fan/components/LoadState';
import { PerformanceCard } from '../../src/features/fan/components/PerformanceCard';
import { lineupDays } from '../../src/features/fan/days';
import { useFavorites } from '../../src/features/fan/hooks/useFavorites';
import { festivalDay, useLineup } from '../../src/features/fan/hooks/useLineup';
import { useNow } from '../../src/features/fan/hooks/useNow';
import { ensurePermission, getPermissionStatus, sendTestNotification } from '../../src/features/fan/notifications';
import { isMockMode } from '../../src/lib/api';
import { colors, radius, spacing, typography } from '../../src/theme';

const ms = (iso: string) => new Date(iso).getTime();

export default function MyScheduleScreen() {
  const { data, isLoading, error, refetch } = useLineup();
  const { ids, isLoaded, isFavorite, toggle } = useFavorites();
  const now = useNow();
  const header = useCollapsingHeader();
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  const days = useMemo(() => {
    if (!data) return [];
    const favs = data.performances
      .filter((p) => ids.has(p.id))
      .sort((a, b) => withDelay(a).starts_at.localeCompare(withDelay(b).starts_at));
    return lineupDays(data.performances)
      .map((day) => ({ day, sets: favs.filter((p) => festivalDay(p.starts_at) === day.key) }))
      .filter((d) => d.sets.length > 0);
  }, [data, ids]);

  // First visit: trigger the iOS "Allow notifications" prompt.
  useEffect(() => {
    void ensurePermission();
  }, []);

  // Demo (mock mode): long-press the title -> test notification in 3 s + permission toast.
  const [toast, setToast] = useState<string | null>(null);
  const testNotification = useCallback(() => {
    void (async () => {
      let status = await getPermissionStatus();
      if (status !== 'granted') {
        await ensurePermission();
        status = await getPermissionStatus();
      }
      const next = data?.performances
        .filter((p) => ids.has(p.id))
        .sort((a, b) => withDelay(a).starts_at.localeCompare(withDelay(b).starts_at))
        .find((p) => new Date(withDelay(p).ends_at).getTime() > Date.now());
      const name = (next && data?.artistsById[next.artist_id]?.name) ?? 'Your next set';
      if (status === 'granted') await sendTestNotification(name);
      setToast(
        status === 'granted'
          ? 'Notifications: granted – test arrives in 3 s'
          : 'Notifications: denied – enable in Settings > Expo Go',
      );
      setTimeout(() => setToast(null), 4000);
    })();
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
      <ParticleField scrollY={header.scrollY} />
      <FanHeader
        title="My schedule"
        collapse={header}
        onTitleLongPress={isMockMode ? testNotification : undefined}
        right={days.length > 0 ? <ShareSlideButton targetRef={cardRef} label="Share" /> : undefined}
      />
      {data && days.length > 0 ? (
        <ScheduleStoryCard
          ref={cardRef}
          sets={days.flatMap((d) => d.sets)}
          artistsById={data.artistsById}
          stagesById={data.stagesById}
        />
      ) : null}
      {!data || !isLoaded ? (
        <LoadState isLoading={isLoading || !isLoaded} error={error} onRetry={refetch} />
      ) : days.length === 0 ? (
        <EmptyState
          emoji="⭐"
          title="No favorites yet"
          message="Star sets in the lineup and they show up here, with a warning when two clash."
          actionLabel="Browse the lineup"
          onAction={() => router.push('/fan/lineup')}
        />
      ) : (
        <Animated.ScrollView onScroll={header.scrollHandler} scrollEventThrottle={16} contentContainerStyle={styles.content}>
          <Button title="✨ Plan my night with AI" onPress={() => router.push({ pathname: '/fan/assistant', params: { plan: '1' } })} />
          {days.map(({ day, sets }) => (
            <View key={day.key} style={styles.day}>
              <Overline>{`${day.label} · ${day.sublabel ?? ''}`}</Overline>
              {sets.map((p, i) => (
                <Fragment key={p.id}>
                  {clashesBefore(sets, i).map((c) => (
                    <ClashWarning key={c.names.join('|')} names={c.names} overlap={c.overlap} />
                  ))}
                  <StaggerItem index={days.slice(0, days.findIndex((d) => d.day.key === day.key)).reduce((a, d) => a + d.sets.length, 0) + i}>
                  <PerformanceCard
                    performance={p}
                    artist={data.artistsById[p.artist_id]}
                    stageName={data.stagesById[p.stage_poi_id]?.name}
                    now={now}
                    isFavorite={isFavorite(p.id)}
                    onToggleFavorite={() => toggle(p.id)}
                    onPress={() => router.push({ pathname: '/fan/lineup/[artistId]', params: { artistId: p.artist_id } })}
                  />
                  </StaggerItem>
                </Fragment>
              ))}
            </View>
          ))}
        </Animated.ScrollView>
      )}
      {toast ? (
        <View pointerEvents="none" style={styles.toast}>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.xl },
  day: { gap: spacing.sm },
});
