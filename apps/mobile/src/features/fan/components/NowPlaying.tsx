import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay as rnDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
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

const BAR_MAX = 12;

/** Small 3-bar equalizer (UI-thread loop). Static when reduced motion is on. */
function Equalizer() {
  const reduced = useReducedMotion();
  return (
    <View style={styles.eq}>
      {[0, 1, 2].map((i) => (
        <EqBar key={i} index={i} reduced={reduced} />
      ))}
    </View>
  );
}

function EqBar({ index, reduced }: { index: number; reduced: boolean }) {
  const h = useSharedValue(reduced ? 0.6 : 0.3);
  useEffect(() => {
    if (reduced) return;
    const dur = 340 + index * 90;
    h.value = rnDelay(index * 110, withRepeat(withSequence(withTiming(1, { duration: dur, easing: Easing.inOut(Easing.quad) }), withTiming(0.25, { duration: dur, easing: Easing.inOut(Easing.quad) })), -1));
  }, [reduced, index, h]);
  const style = useAnimatedStyle(() => ({ height: BAR_MAX * h.value }));
  return <Animated.View style={[styles.eqBar, style]} />;
}

/** LIVE label with a soft neon pulse. */
function LiveLabel() {
  const reduced = useReducedMotion();
  const p = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    p.value = withRepeat(withSequence(withTiming(0.45, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1);
  }, [reduced, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, textShadowRadius: 4 + 10 * p.value, transform: [{ scale: 1 + (p.value - 0.45) * (0.06 / 0.55) }] }));
  return (
    <Animated.Text style={[typography.overline, { color: colors.primary, textShadowColor: colors.primary, transformOrigin: 'left center' }, style]}>Live now</Animated.Text>
  );
}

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
              {live ? <LiveLabel /> : <Overline color={colors.textDim}>Quiet now</Overline>}
              <View style={styles.nameRow}>
                <Text style={[typography.heading, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
                  {liveArtist?.name ?? '—'}
                </Text>
                {live ? <Equalizer /> : null}
              </View>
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
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  eq: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: BAR_MAX },
  eqBar: { width: 3, borderRadius: 1.5, backgroundColor: colors.primary },
  body: { marginTop: spacing.sm, gap: 2 },
});
