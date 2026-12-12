import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatTime, withDelay, type Artist, type Performance, type Poi } from '@redirect/shared';
import { GradientBackground } from '../../../components/GradientBackground';
import { Overline } from '../../../components/Overline';
import { Separator } from '../../../components/Separator';
import { StageTag } from '../../../components/StageTag';
import { TimeSlot } from '../../../components/TimeSlot';
import { colors, spacing, typography } from '../../../theme';

export const STORY_W = 360;
export const STORY_H = 640;
const MAX_ROWS = 7;

export type ScheduleStoryCardProps = {
  sets: Performance[];
  artistsById: Record<string, Artist>;
  stagesById: Record<string, Poi>;
};

/** 9:16 card rendered off-screen and captured for sharing. */
export const ScheduleStoryCard = forwardRef<ComponentRef<typeof View>, ScheduleStoryCardProps>(function ScheduleStoryCard(
  { sets, artistsById, stagesById },
  ref,
) {
  const shown = sets.slice(0, MAX_ROWS);
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <GradientBackground variant="sunset" direction="diagonal" fill />
      <View style={styles.inner}>
        <Overline>Echo Fields 2026</Overline>
        <Text style={[typography.display, styles.title]}>MY NIGHT AT ECHO FIELDS</Text>
        <View style={styles.list}>
          {shown.map((p, i) => {
            const s = withDelay(p);
            const stage = stagesById[p.stage_poi_id]?.name;
            return (
              <View key={p.id} style={styles.row}>
                {i > 0 ? (
                  <Text style={[typography.heading, { color: colors.accent, opacity: 0.8 }]}>
                    <Separator variant="arrow" />
                  </Text>
                ) : null}
                <TimeSlot time={formatTime(s.starts_at)} title={(artistsById[p.artist_id]?.name ?? 'TBA').toUpperCase()} />
                {stage ? <StageTag name={stage} size="sm" /> : null}
              </View>
            );
          })}
          {sets.length > shown.length ? (
            <Text style={[typography.label, { color: colors.text }]}>{`+ ${sets.length - shown.length} more`}</Text>
          ) : null}
        </View>
        <Text style={[typography.label, styles.foot]}>Planned with Redirect</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { position: 'absolute', left: -2 * STORY_W, top: 0, width: STORY_W, height: STORY_H, backgroundColor: colors.bg, overflow: 'hidden' },
  inner: { flex: 1, padding: spacing.xl, gap: spacing.md },
  title: { color: colors.text, fontSize: 38, lineHeight: 48, paddingTop: 4 },
  list: { flex: 1, gap: spacing.sm, justifyContent: 'center' },
  row: { gap: 4 },
  foot: { color: colors.text, opacity: 0.8, textAlign: 'center' },
});
