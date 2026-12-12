import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, typography } from '../../theme';

export const MARKER_W = 32;
export const MARKER_H = 44;
const MAGENTA = '#E5239D';

/** "Dropped pin" teardrop; the tip is the bottom-center of the box. Drops in when x/y change. */
export function MapMarker({ x, y, label }: { x: number; y: number; label?: string }) {
  const drop = useSharedValue(0);
  useEffect(() => {
    drop.value = 0;
    drop.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.back(1.6)) });
  }, [x, y, drop]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, drop.value * 2),
    transform: [{ translateY: (1 - drop.value) * -28 }],
  }));

  return (
    <Animated.View style={style} pointerEvents="none">
      {label ? (
        <View style={styles.captionBox}>
          <Text style={[typography.overline, styles.caption]} numberOfLines={1}>
            {label}
          </Text>
        </View>
      ) : null}
      <Svg width={MARKER_W} height={MARKER_H} viewBox="0 0 32 44">
        <Path
          d="M16 43 C16 43 2 27 2 15.5 C2 7.5 8.3 2 16 2 C23.7 2 30 7.5 30 15.5 C30 27 16 43 16 43 Z"
          fill={MAGENTA}
          stroke="#FFFFFF"
          strokeWidth={2}
        />
        <Circle cx={16} cy={15.5} r={5.5} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  captionBox: {
    position: 'absolute',
    bottom: MARKER_H + 2,
    alignSelf: 'center',
    width: 120,
    left: (MARKER_W - 120) / 2,
    alignItems: 'center',
  },
  caption: {
    fontSize: 10,
    color: colors.text,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden',
  },
});
