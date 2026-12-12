import type { Alert } from '@redirect/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { colors, spacing, typography } from '@/theme';
import { alertPriorityTone, formatAlertTime } from '../utils/alerts';

type Props = { alert: Alert; onPress?: () => void };

/** One alert in the Alerts list. */
export function AlertBanner({ alert, onPress }: Props) {
  const tone = alertPriorityTone[alert.priority];
  return (
    <Card tone={alert.priority === 'info' ? undefined : tone} onPress={onPress} accessibilityLabel={`${alert.priority} alert: ${alert.title}`}>
      <View style={styles.header}>
        <Badge label={alert.priority.toUpperCase()} tone={tone} dot />
        <Text style={[typography.caption, styles.time]}>{formatAlertTime(alert.created_at)}</Text>
      </View>
      <Text style={[typography.heading, styles.title]}>{alert.title}</Text>
      <Text style={[typography.body, styles.body]}>{alert.body}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  time: { color: colors.textDim },
  title: { color: colors.text },
  body: { color: colors.textMuted, marginTop: spacing.xxs },
});
