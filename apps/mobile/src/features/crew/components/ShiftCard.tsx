import { formatRange, minutesUntil, type CurrentShift } from '@redirect/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Overline } from '@/components/Overline';
import { colors, spacing, typography } from '@/theme';
import { formatDuration } from '../utils/format';
import { CheckInControl } from './CheckInControl';

type Props = { current: CurrentShift; now: number };

export function ShiftCard({ current, now }: Props) {
  const { shift, post, team } = current;
  const startsIn = minutesUntil(shift.starts_at, now);
  const endsIn = minutesUntil(shift.ends_at, now);
  const isActive = startsIn <= 0 && endsIn > 0;

  const timing = isActive ? `${formatDuration(endsIn)} left` : startsIn > 0 ? `Starts in ${formatDuration(startsIn)}` : 'Ended';

  return (
    <Card glow={isActive}>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Overline>{isActive ? 'On shift now' : 'Next shift'}</Overline>
          <Badge label={team.name} tone="info" />
        </View>
        <Text style={[typography.title, styles.timing]}>{timing}</Text>
        <Text style={[typography.bodyStrong, styles.title]}>{shift.title}</Text>
        <Text style={[typography.body, styles.muted]}>
          📍 {post?.name ?? 'No post assigned'} · {formatRange(shift)}
        </Text>
        <CheckInControl current={current} canCheckIn={isActive} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  timing: { color: colors.primary },
  title: { color: colors.text },
  muted: { color: colors.textMuted },
});
