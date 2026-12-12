import type { QueueLevel } from '@redirect/shared';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, queueColor, radius, spacing, typography, withAlpha } from '../theme';

export type QueueMeterProps = {
  level: QueueLevel;
  waitMin?: number;
  size?: 'sm' | 'lg';
  style?: StyleProp<ViewStyle>;
};

const FILLED: Record<QueueLevel, number> = { low: 1, medium: 2, high: 3 };
const LABEL: Record<QueueLevel, string> = { low: 'Short queue', medium: 'Busy', high: 'Long queue' };

export function QueueMeter({ level, waitMin, size = 'sm', style }: QueueMeterProps) {
  const color = queueColor[level];
  const lg = size === 'lg';
  const wait = waitMin != null ? `~${Math.round(waitMin)} min` : undefined;

  return (
    <View
      style={[styles.row, lg && styles.rowLg, style]}
      accessibilityRole="text"
      accessibilityLabel={`${LABEL[level]}${wait ? `, about ${Math.round(waitMin!)} minutes` : ''}`}
    >
      <View style={styles.bars}>
        {[1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              lg ? styles.barLg : styles.bar,
              { height: (lg ? 10 : 6) + i * (lg ? 7 : 4) },
              { backgroundColor: i <= FILLED[level] ? color : withAlpha(color, 0.2) },
            ]}
          />
        ))}
      </View>
      <View>
        <Text style={[lg ? typography.heading : typography.caption, { color }]}>{lg ? LABEL[level] : wait ?? LABEL[level]}</Text>
        {lg && wait ? <Text style={[typography.label, { color: colors.textMuted }]}>{wait} wait</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowLg: { gap: spacing.md },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 5, borderRadius: radius.sm },
  barLg: { width: 10, borderRadius: radius.sm },
});
