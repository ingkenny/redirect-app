import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing, toneColor, typography, withAlpha, type Tone } from '../theme';

export type BadgeProps = {
  label: string;
  tone?: Tone;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Badge({ label, tone = 'neutral', dot = false, style }: BadgeProps) {
  const c = toneColor[tone];
  return (
    <View style={[styles.badge, { backgroundColor: withAlpha(c, 0.16), borderColor: withAlpha(c, 0.6) }, style]}>
      {dot && <View style={[styles.dot, { backgroundColor: c }]} />}
      <Text style={[typography.caption, styles.text, { color: c }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 1,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  text: { textTransform: 'uppercase', letterSpacing: 0.6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
