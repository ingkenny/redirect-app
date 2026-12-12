import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme';

export type StageTone = 'main' | 'sunrise' | 'palm' | 'dome' | 'neutral';

const stageStyles: Record<StageTone, { colors: readonly [string, string]; fg: string; tail: string }> = {
  main: { colors: ['#C42AB0', colors.violet], fg: colors.text, tail: '#4A1E9E' },
  sunrise: { colors: [colors.orange, colors.yellow], fg: colors.onPrimary, tail: '#C8601F' },
  palm: { colors: [colors.sea, colors.primary], fg: colors.onPrimary, tail: '#0E7FA8' },
  dome: { colors: [colors.primary, colors.success], fg: colors.onPrimary, tail: '#1F8A3A' },
  neutral: { colors: [colors.surfaceRaised, colors.border], fg: colors.text, tail: colors.surface },
};

/** Tone from a stage name: Main Stage, Sunrise Stage, Palm Stage, Driftwood Dome. Pass `tone` to override. */
export function stageToneFor(name: string): StageTone {
  const n = name.toLowerCase();
  if (n.includes('main')) return 'main';
  if (n.includes('sunrise') || n.includes('sunset') || n.includes('beach')) return 'sunrise';
  if (n.includes('palm')) return 'palm';
  if (n.includes('dome') || n.includes('driftwood')) return 'dome';
  return 'neutral';
}

export type StageTagProps = {
  name: string;
  tone?: StageTone;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
};

/** Ribbon-style banner label for a stage. */
export function StageTag({ name, tone, size = 'md', style }: StageTagProps) {
  const t = stageStyles[tone ?? stageToneFor(name)];
  const h = size === 'sm' ? 24 : 32;
  const tailW = h * 0.4;
  return (
    <View style={[styles.row, style]} accessibilityLabel={name}>
      <View style={[styles.tail, { height: h * 0.8, width: tailW, backgroundColor: t.tail, marginRight: -2 }]}>
        <View style={[styles.notch, notch(h * 0.4, 'left')]} />
      </View>
      <LinearGradient
        colors={t.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.body, { height: h, paddingHorizontal: size === 'sm' ? spacing.sm : spacing.md }]}
      >
        <Text
          style={[size === 'sm' ? typography.overline : typography.buttonLabel, { color: t.fg }]}
          numberOfLines={1}
        >
          {name}
        </Text>
      </LinearGradient>
      <View style={[styles.tail, { height: h * 0.8, width: tailW, backgroundColor: t.tail, marginLeft: -2 }]}>
        <View style={[styles.notch, notch(h * 0.4, 'right')]} />
      </View>
    </View>
  );
}

/** A bg-colored triangle cut into the outer edge of a tail. */
function notch(half: number, side: 'left' | 'right'): ViewStyle {
  return side === 'left'
    ? { left: 0, borderTopWidth: half, borderBottomWidth: half, borderLeftWidth: half * 0.7, borderLeftColor: colors.bg }
    : { right: 0, borderTopWidth: half, borderBottomWidth: half, borderRightWidth: half * 0.7, borderRightColor: colors.bg };
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  body: { justifyContent: 'center', borderRadius: 3, transform: [{ skewX: '-6deg' }], zIndex: 1 },
  tail: { overflow: 'hidden', justifyContent: 'center', marginTop: 8 },
  notch: {
    position: 'absolute',
    top: 0,
    width: 0,
    height: 0,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
});
