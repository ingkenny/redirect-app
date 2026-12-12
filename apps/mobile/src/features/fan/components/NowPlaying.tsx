import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatTime, withDelay, type Artist, type Performance, type Poi } from '@redirect/shared';
import { Card } from '../../../components/Card';
import { Overline } from '../../../components/Overline';
import { StageTag } from '../../../components/StageTag';
import { colors, spacing, typography } from '../../../theme';
import { setState } from '../hooks/useLineup';

export type NowPlayingProps = {
  stages: Poi[];
  /** Sorted by start time. */
  performances: Performance[];
  artistsById: Record<string, Artist>;
  now: number;
  onPressArtist: (artistId: string) => void;
};

/** Horizontal strip: one card per stage with what is live now and what is next. */
export function NowPlaying({ stages, performances, artistsById, now, onPressArtist }: NowPlayingProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.noGrow}>
      {stages.map((stage) => {
        const sets = performances.filter((p) => p.stage_poi_id === stage.id);
        const live = sets.find((p) => setState(p, now) === 'live');
        const next = sets.find((p) => setState(p, now) === 'upcoming');
        const target = live ?? next;
        const liveArtist = live ? artistsById[live.artist_id] : undefined;
        const nextArtist = next ? artistsById[next.artist_id] : undefined;
        return (
          <Card
            key={stage.id}
            glow={!!live}
            style={styles.card}
            onPress={target ? () => onPressArtist(target.artist_id) : undefined}
            accessibilityLabel={`${stage.name}: ${liveArtist?.name ?? 'nothing live'}`}
          >
            <StageTag name={stage.name} size="sm" />
            <View style={styles.body}>
              <Overline color={live ? colors.primary : colors.textDim}>{live ? 'Live now' : 'Quiet now'}</Overline>
              <Text style={[typography.heading, { color: colors.text }]} numberOfLines={1}>
                {liveArtist?.name ?? '—'}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                {next && nextArtist
                  ? `Next ${formatTime(withDelay(next).starts_at)} · ${nextArtist.name}${next.delay_min > 0 ? ` (+${next.delay_min})` : ''}`
                  : 'No more sets today'}
              </Text>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  noGrow: { flexGrow: 0 },
  card: { width: 230 },
  body: { marginTop: spacing.sm, gap: 2 },
});
