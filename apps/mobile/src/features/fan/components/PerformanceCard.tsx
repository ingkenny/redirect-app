import { StyleSheet, Text, View } from 'react-native';
import { formatTime, withDelay, type Artist, type Performance } from '@redirect/shared';
import { Badge } from '../../../components/Badge';
import { Card } from '../../../components/Card';
import { StageTag } from '../../../components/StageTag';
import { TimeSlot } from '../../../components/TimeSlot';
import { colors, spacing, typography } from '../../../theme';
import { setState } from '../hooks/useLineup';
import { FavoriteStar } from './FavoriteStar';

export type PerformanceCardProps = {
  performance: Performance;
  artist: Artist | undefined;
  now: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPress?: () => void;
  /** Show the stage ribbon (e.g. in My schedule). */
  stageName?: string;
};

/** One set: "21:30 • ARTIST", genre, live / delayed badges and a favorite star. */
export function PerformanceCard({ performance, artist, now, isFavorite, onToggleFavorite, onPress, stageName }: PerformanceCardProps) {
  const state = setState(performance, now);
  const shifted = withDelay(performance);
  const name = artist?.name ?? 'TBA';
  return (
    <Card glow={state === 'live'} onPress={onPress} accessibilityLabel={`${name}, ${formatTime(shifted.starts_at)}`} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.main}>
          {stageName ? <StageTag name={stageName} size="sm" style={styles.tag} /> : null}
          <TimeSlot time={formatTime(shifted.starts_at)} title={name.toUpperCase()} muted={state === 'done'} />
          <View style={styles.meta}>
            {artist?.genre ? <Text style={[typography.caption, { color: colors.textMuted }]}>{artist.genre}</Text> : null}
            <Text style={[typography.caption, { color: colors.textDim }]}>until {formatTime(shifted.ends_at)}</Text>
            {state === 'live' ? <Badge label="Live now" tone="success" dot /> : null}
            {performance.delay_min > 0 && state !== 'done' ? (
              <Badge label={`+${performance.delay_min} min`} tone="warning" />
            ) : null}
          </View>
        </View>
        <FavoriteStar active={isFavorite} onToggle={onToggleFavorite} label={name} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: spacing.md, paddingRight: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  main: { flex: 1, gap: spacing.xs },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  tag: { marginBottom: spacing.xs },
});
