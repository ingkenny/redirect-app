import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors } from '../../theme';
import { poiKindMeta } from './poiKinds';
import type { PoiKind } from './types';

export const PIN_SIZE = 34;

export type MapPinProps = {
  kind: PoiKind;
  highlighted?: boolean;
  size?: number;
  /** Optional ring color override, e.g. queue color for activations. */
  color?: string;
};

/** Dark violet disc, ring colored per POI kind, magenta pulse when highlighted. */
export function MapPin({ kind, highlighted = false, size = PIN_SIZE, color }: MapPinProps) {
  const meta = poiKindMeta[kind];
  const ring = highlighted ? colors.accent : (color ?? meta.color);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (highlighted) {
      pulse.value = 0;
      pulse.value = withRepeat(withTiming(1, { duration: 1200 }), -1, false);
    } else {
      cancelAnimation(pulse);
      pulse.value = 0;
    }
  }, [highlighted, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: highlighted ? 0.75 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + pulse.value * 1.5 }],
  }));

  const s = highlighted ? size * 1.25 : size;
  return (
    <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: s / 2, backgroundColor: colors.accent }, pulseStyle]} />
      <View
        style={[
          styles.disc,
          {
            width: s,
            height: s,
            borderRadius: s / 2,
            borderColor: ring,
            borderWidth: highlighted ? 3 : Math.max(2, s * 0.08),
          },
        ]}
      >
        <Text style={{ fontSize: s * 0.46 }} allowFontScaling={false}>
          {meta.glyph}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
});
