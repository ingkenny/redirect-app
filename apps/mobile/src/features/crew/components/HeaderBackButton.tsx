// Back button for crew screens that live outside the tab bar (they have no native back).
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, hitSlop, spacing, typography } from '@/theme';

export function HeaderBackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      hitSlop={hitSlop}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/crew/now'))}
      style={styles.button}
    >
      <Text style={[typography.bodyStrong, styles.label]}>‹ Back</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: spacing.lg },
  label: { color: colors.text },
});
