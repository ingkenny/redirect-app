import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountButton } from '../../../components/AccountButton';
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
          <AccountButton subtitle="Signed in as festival-goer" />
        </View>
        </Animated.View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  // Right inset keeps the account button clear of the Expo Go dev gear.
  inner: { paddingLeft: spacing.lg, paddingRight: 64, paddingBottom: spacing.md, paddingTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1 },
  overline: { overflow: 'hidden' },
  title: { transformOrigin: 'left center' },
});
