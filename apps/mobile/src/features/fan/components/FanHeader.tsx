import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '../../../components/GradientBackground';
import { Overline } from '../../../components/Overline';
import { colors, spacing, typography } from '../../../theme';
import { useDemoPhaseCycle } from '../hooks/useDemoPhaseCycle';

export type FanHeaderProps = {
  title: string;
  overline?: string;
  left?: ReactNode;
  right?: ReactNode;
  /** Overrides the demo long-press (phase cycle) on the title. */
  onTitleLongPress?: () => void;
};

export function FanHeader({ title, overline = 'Echo Fields 2026', left, right, onTitleLongPress }: FanHeaderProps) {
  // Mock mode: long-press the header text to cycle the festival phase (demo).
  const cyclePhase = useDemoPhaseCycle();
  return (
    <GradientBackground variant="night">
      <SafeAreaView edges={['top']} style={styles.inner}>
        <View style={styles.row}>
          {left}
          <Pressable style={styles.text} onLongPress={onTitleLongPress ?? cyclePhase} disabled={!onTitleLongPress && !cyclePhase} delayLongPress={600}>
            <Overline>{overline}</Overline>
            <Text style={[typography.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          </Pressable>
          {right}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  inner: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, paddingTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1 },
});
