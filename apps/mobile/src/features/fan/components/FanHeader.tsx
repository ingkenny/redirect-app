import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AccountSheet } from './AccountSheet';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '../../../components/GradientBackground';
import { Overline } from '../../../components/Overline';
import { colors, spacing, typography } from '../../../theme';
import { useDemoPhaseCycle } from '../hooks/useDemoPhaseCycle';
import type { CollapsingHeader } from '../hooks/useCollapsingHeader';

export type FanHeaderProps = {
  title: string;
  overline?: string;
  left?: ReactNode;
  right?: ReactNode;
  /** Overrides the demo long-press (phase cycle) on the title. */
  onTitleLongPress?: () => void;
  /** From useCollapsingHeader(): collapses the header while the list scrolls. */
  collapse?: Pick<CollapsingHeader, 'headerStyle' | 'titleStyle' | 'overlineStyle'>;
};

export function FanHeader({ title, overline = 'Echo Fields 2026', left, right, onTitleLongPress, collapse }: FanHeaderProps) {
  // Mock mode: long-press the header text to cycle the festival phase (demo).
  const cyclePhase = useDemoPhaseCycle();
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <GradientBackground variant="night" animated>
      <SafeAreaView edges={['top']}>
        <Animated.View style={[styles.inner, collapse?.headerStyle]}>
        <View style={styles.row}>
          {left}
          <Pressable style={styles.text} onLongPress={onTitleLongPress ?? cyclePhase} disabled={!onTitleLongPress && !cyclePhase} delayLongPress={600}>
            <Animated.View style={[styles.overline, collapse?.overlineStyle]}>
              <Overline>{overline}</Overline>
            </Animated.View>
            <Animated.Text style={[typography.title, { color: colors.text }, styles.title, collapse?.titleStyle]} numberOfLines={1}>
              {title}
            </Animated.Text>
          </Pressable>
          {right}
          <Pressable style={styles.account} onPress={() => setAccountOpen(true)} accessibilityRole="button" accessibilityLabel="Account">
            <Text style={styles.accountIcon}>👤</Text>
          </Pressable>
        </View>
        <AccountSheet visible={accountOpen} onClose={() => setAccountOpen(false)} />
        </Animated.View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  // Right inset keeps the account button clear of the Expo Go dev gear.
  inner: { paddingLeft: spacing.lg, paddingRight: 64, paddingBottom: spacing.md, paddingTop: spacing.sm },
  account: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  accountIcon: { fontSize: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1 },
  overline: { overflow: 'hidden' },
  title: { transformOrigin: 'left center' },
});
