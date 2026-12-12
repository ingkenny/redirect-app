import { Animated, StyleSheet, View } from 'react-native';
import { colors, spacing, withAlpha } from '../../theme';

export type StoryProgressBarProps = {
  count: number;
  index: number;
  /** 0..1 progress of the current slide. */
  progress: Animated.Value;
};

export function StoryProgressBar({ count, index, progress }: StoryProgressBarProps) {
  return (
    <View style={styles.row} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.track}>
          {i < index ? <View style={[styles.fill, styles.full]} /> : null}
          {i === index ? <Animated.View style={[styles.fill, styles.full, { transform: [{ scaleX: progress }] }]} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  track: { flex: 1, height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: withAlpha(colors.text, 0.3) },
  fill: { backgroundColor: colors.text, transformOrigin: 'left' },
  full: { ...StyleSheet.absoluteFill },
});
