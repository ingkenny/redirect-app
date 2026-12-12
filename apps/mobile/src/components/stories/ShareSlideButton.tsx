import * as Sharing from 'expo-sharing';
import { useState, type ComponentRef, type RefObject } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { colors, hitSlop, minTouch, radius, spacing, typography, withAlpha } from '../../theme';

export type ShareSlideButtonProps = {
  /** View to capture (must have collapsable={false}). */
  targetRef: RefObject<ComponentRef<typeof View> | null>;
  label?: string;
  onShareStart?: () => void;
  onShareEnd?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ShareSlideButton({ targetRef, label = 'Share', onShareStart, onShareEnd, style }: ShareSlideButtonProps) {
  const [busy, setBusy] = useState(false);

  const share = async () => {
    if (busy || !targetRef.current) return;
    setBusy(true);
    onShareStart?.();
    try {
      const uri = await captureRef(targetRef, { format: 'png', quality: 1, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your festival moment' });
      }
    } catch {
      // User cancelled or capture failed: nothing to do.
    } finally {
      setBusy(false);
      onShareEnd?.();
    }
  };

  return (
    <Pressable
      onPress={share}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel="Share this slide"
      style={({ pressed }) => [styles.btn, pressed && styles.pressed, style]}
    >
      {busy ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text style={[typography.buttonLabel, { color: colors.text }]}>↗ {label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: minTouch,
    minWidth: minTouch,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(colors.bg, 0.55),
    borderWidth: 1,
    borderColor: withAlpha(colors.text, 0.35),
  },
  pressed: { backgroundColor: withAlpha(colors.accent, 0.45) },
});
