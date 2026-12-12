import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { formatRange, type Activation } from '@redirect/shared';
import { Badge } from '../../../components/Badge';
import { Card } from '../../../components/Card';
import { QueueMeter } from '../../../components/QueueMeter';
import { colors, radius, spacing, typography } from '../../../theme';
import type { ActivationState } from '../hooks/useActivations';

export type ActivationCardProps = {
  activation: Activation;
  state: ActivationState;
  onPress?: () => void;
};

export function ActivationCard({ activation: a, state, onPress }: ActivationCardProps) {
  const done = state === 'done';
  return (
    <Card glow={state === 'live'} onPress={onPress} accessibilityLabel={`${a.brand}: ${a.title}`}>
      <View style={[styles.row, done && styles.dim]}>
        {a.image_url ? (
          <Image source={{ uri: a.image_url }} style={styles.thumb} contentFit="cover" accessibilityIgnoresInvertColors />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Text style={styles.emoji}>🎁</Text>
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.top}>
            <Text style={[typography.caption, { color: colors.primary }]}>{a.brand.toUpperCase()}</Text>
            {state === 'live' ? <Badge label="Open now" tone="success" dot /> : done ? <Badge label="Ended" /> : null}
          </View>
          <Text style={[typography.heading, { color: colors.text }]} numberOfLines={2}>{a.title}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>{formatRange(a)}</Text>
          {!done ? <QueueMeter level={a.queue_level} style={styles.meter} /> : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  dim: { opacity: 0.5 },
  thumb: { width: 72, height: 72, borderRadius: radius.md },
  thumbEmpty: { backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 30 },
  body: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  meter: { marginTop: spacing.xs },
});
