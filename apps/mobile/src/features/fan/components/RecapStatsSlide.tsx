import { StyleSheet, Text, View } from 'react-native';
import type { RecapStats } from '@redirect/shared';
import { GradientBackground } from '../../../components/GradientBackground';
import { Overline } from '../../../components/Overline';
import { StageTag } from '../../../components/StageTag';
import { colors, spacing, typography } from '../../../theme';

/** "Your night" personal stats. */
export function RecapStatsSlide({ stats }: { stats: RecapStats }) {
  return (
    <GradientBackground variant="sunset" style={styles.root}>
      <Overline color={colors.text}>Your night</Overline>
      <Stat value={`${stats.favorites_seen}/${stats.favorites_total}`} label="favorite sets seen" />
      <Stat value={`${stats.hours_at_festival}h`} label="on the dancefloor" />
      {stats.most_visited_stage ? (
        <View style={styles.stat}>
          <Text style={[typography.label, styles.label]}>You lived at</Text>
          <StageTag name={stats.most_visited_stage} />
        </View>
      ) : null}
    </GradientBackground>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[typography.display, styles.value]}>{value}</Text>
      <Text style={[typography.label, styles.label]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  stat: { gap: spacing.xs, alignItems: 'flex-start' },
  value: { color: colors.text, fontSize: 72, lineHeight: 90, paddingTop: 4 },
  label: { color: colors.text },
});
