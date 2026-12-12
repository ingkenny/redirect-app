import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';
import { GradientBackground } from './GradientBackground';

export type ScreenBackground = 'plain' | 'night' | 'sunset';

export type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  background?: ScreenBackground;
  style?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = ['top'],
  background = 'plain',
  style,
}: ScreenProps) {
  const inner = padded ? styles.padded : undefined;
  return (
    <View style={styles.root}>
      {background !== 'plain' && <GradientBackground variant={background} fill />}
      <SafeAreaView style={styles.fill} edges={edges}>
        {scroll ? (
          <ScrollView contentContainerStyle={[inner, style]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, inner, style]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  padded: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
