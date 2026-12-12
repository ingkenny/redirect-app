import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { format } from 'date-fns';
import { formatRange, withDelay } from '@redirect/shared';
import { Badge } from '../../../src/components/Badge';
import { Button } from '../../../src/components/Button';
import { Card } from '../../../src/components/Card';
import { EmptyState } from '../../../src/components/EmptyState';
import { Overline } from '../../../src/components/Overline';
import { StageTag } from '../../../src/components/StageTag';
import { FanHeader } from '../../../src/features/fan/components/FanHeader';
import { FavoriteStar } from '../../../src/features/fan/components/FavoriteStar';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { useFavorites } from '../../../src/features/fan/hooks/useFavorites';
import { setState, useLineup } from '../../../src/features/fan/hooks/useLineup';
import { useNow } from '../../../src/features/fan/hooks/useNow';
import { colors, radius, spacing, typography } from '../../../src/theme';

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/fan/lineup');
}

export default function ArtistScreen() {
  const { artistId } = useLocalSearchParams<{ artistId: string }>();
  const { data, isLoading, error, refetch } = useLineup();
  const { isFavorite, toggle } = useFavorites();
  const now = useNow();

  const artist = data?.artistsById[artistId ?? ''];
  const sets = data?.performances.filter((p) => p.artist_id === artistId) ?? [];
  const back = <Button title="‹" variant="ghost" onPress={goBack} accessibilityLabel="Back" />;

  return (
    <View style={styles.root}>
      <FanHeader title={artist?.name ?? 'Artist'} overline="Lineup" left={back} />
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : !artist ? (
        <EmptyState emoji="🎤" title="Artist not found" actionLabel="Back to lineup" onAction={goBack} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <LinearGradient colors={[colors.accent, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
            <Text style={[typography.display, { color: colors.onPrimary }]}>{initials(artist.name)}</Text>
          </LinearGradient>
          {artist.genre ? <Overline>{artist.genre}</Overline> : null}
          <Text style={[typography.display, { color: colors.text }]}>{artist.name.toUpperCase()}</Text>
          {artist.bio ? <Text style={[typography.body, { color: colors.textMuted }]}>{artist.bio}</Text> : null}

          <Button
            title="Listen on Spotify"
            size="lg"
            onPress={() => void Linking.openURL(`https://open.spotify.com/search/${encodeURIComponent(artist.name)}`)}
          />
          <Button
            title="YouTube Music"
            size="lg"
            variant="secondary"
            onPress={() => void Linking.openURL(`https://music.youtube.com/search?q=${encodeURIComponent(artist.name)}`)}
          />

          <Overline style={styles.section}>{sets.length === 1 ? 'Set' : 'Sets'}</Overline>
          {sets.length === 0 ? (
            <Text style={[typography.body, { color: colors.textMuted }]}>No sets announced yet.</Text>
          ) : (
            sets.map((p) => {
              const stage = data.stagesById[p.stage_poi_id];
              const state = setState(p, now);
              const shifted = withDelay(p);
              return (
                <Card key={p.id} glow={state === 'live'}>
                  <View style={styles.setRow}>
                    <View style={styles.setMain}>
                      <StageTag name={stage?.name ?? 'Stage'} size="sm" />
                      <Text style={[typography.heading, { color: colors.primary }]}>{formatRange(shifted)}</Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]}>{format(new Date(shifted.starts_at), 'EEEE d MMM')}</Text>
                      <View style={styles.badges}>
                        {state === 'live' ? <Badge label="Live now" tone="success" dot /> : null}
                        {state === 'done' ? <Badge label="Finished" /> : null}
                        {p.delay_min > 0 && state !== 'done' ? <Badge label={`+${p.delay_min} min`} tone="warning" /> : null}
                      </View>
                    </View>
                    <FavoriteStar active={isFavorite(p.id)} onToggle={() => toggle(p.id)} label={artist.name} />
                  </View>
                  <Button
                    title="Show on map"
                    variant="secondary"
                    style={styles.mapBtn}
                    onPress={() => router.push({ pathname: '/fan/map', params: { poi: p.stage_poi_id } })}
                  />
                </Card>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.sm },
  avatar: { width: 112, height: 112, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  section: { marginTop: spacing.lg },
  setRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  setMain: { flex: 1, gap: spacing.xs },
  badges: { flexDirection: 'row', gap: spacing.sm },
  mapBtn: { marginTop: spacing.md },
});
