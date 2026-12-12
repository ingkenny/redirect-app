import { router } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '../../../theme';
import { dismissBanner, getBanner, subscribeBanner } from '../notifications';

/** Top banner that slides down for 4 s; fallback when system notifications are unavailable. */
export function InAppBanner() {
  const b = useSyncExternalStore(subscribeBanner, getBanner);
  const insets = useSafeAreaInsets();
  const y = useSharedValue(-160);
  useEffect(() => {
    y.value = b ? withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) }) : -160;
  }, [b, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  if (!b) return null;
  return (
    <Animated.View style={[styles.wrap, { top: insets.top + spacing.sm }, style]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          dismissBanner();
          if (b.url) router.push(b.url as never);
        }}
        style={[styles.card, b.critical && { borderColor: colors.accent }]}
      >
        <Text style={[typography.overline, { color: colors.accent }]}>🔔 Echo Fields</Text>
        <Text style={[typography.title, { color: colors.text }]} numberOfLines={1}>
          {b.title}
        </Text>
        <Text style={[typography.body, { color: colors.textDim }]} numberOfLines={2}>
          {b.body}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg, zIndex: 50 },
  card: {
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
});
