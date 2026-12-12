import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '../../../components/GradientBackground';
import { Overline } from '../../../components/Overline';
import { colors, spacing, typography } from '../../../theme';

export type FanHeaderProps = {
  title: string;
  overline?: string;
  left?: ReactNode;
  right?: ReactNode;
};

export function FanHeader({ title, overline = 'Echo Fields 2026', left, right }: FanHeaderProps) {
  return (
    <GradientBackground variant="night">
      <SafeAreaView edges={['top']} style={styles.inner}>
        <View style={styles.row}>
          {left}
          <View style={styles.text}>
            <Overline>{overline}</Overline>
            <Text style={[typography.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          </View>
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
