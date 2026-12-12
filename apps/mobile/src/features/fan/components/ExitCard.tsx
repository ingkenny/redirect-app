import { StyleSheet, Text, View } from 'react-native';
import type { RankedExit } from '@redirect/shared';
import { Badge } from '../../../components/Badge';
import { Card } from '../../../components/Card';
import { QueueMeter } from '../../../components/QueueMeter';
import { colors, spacing, typography } from '../../../theme';

export type ExitCardProps = {
  exit: RankedExit;
  best?: boolean;
  onPress?: () => void;
};

export function ExitCard({ exit, best = false, onPress }: ExitCardProps) {
  const { poi, gate, walk_min, total_min } = exit;
  const closed = !gate.is_open;
  return (
    <Card glow={best} onPress={onPress} accessibilityLabel={`${poi.name}${closed ? ', closed' : `, about ${total_min} minutes`}`}>
      <View style={[styles.row, closed && styles.closed]}>
        <View style={styles.body}>
          <View style={styles.top}>
            {best ? <Badge label="Best way out" tone="success" dot /> : null}
            {closed ? <Badge label="Closed" tone="critical" /> : null}
          </View>
          <Text style={[typography.heading, { color: colors.text }]}>{poi.name}</Text>
          {poi.description ? <Text style={[typography.caption, { color: colors.textMuted }]}>{poi.description}</Text> : null}
          {!closed ? (
            <>
              <Text style={[typography.caption, { color: colors.textDim }]}>
                🚶 {walk_min} min walk · ⏳ {gate.wait_min} min wait
              </Text>
              <QueueMeter level={gate.queue_level} waitMin={gate.wait_min} style={styles.meter} />
            </>
          ) : null}
        </View>
        {!closed ? (
          <View style={styles.total}>
            <Text style={[typography.display, { color: best ? colors.primary : colors.text }]}>{total_min}</Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>min</Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  closed: { opacity: 0.4 },
  body: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', gap: spacing.sm },
  meter: { marginTop: spacing.xs },
  total: { alignItems: 'center', minWidth: 56 },
});
