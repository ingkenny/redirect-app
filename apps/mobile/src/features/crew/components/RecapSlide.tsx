import { StyleSheet, Text, View } from 'react-native';

import { GradientBackground } from '@/components/GradientBackground';
import { colors, spacing, typography } from '@/theme';

type Props = { overline: string; big: string; caption?: string; variant?: 'night' | 'sunset' };

/** One full-screen recap story slide: overline, a big number or phrase, a caption. */
export function RecapSlide({ overline, big, caption, variant = 'night' }: Props) {
  return (
    <View style={styles.root}>
      <GradientBackground variant={variant} fill />
      <Text style={[typography.overline, styles.overline]}>{overline}</Text>
      <Text style={[typography.display, styles.big]} adjustsFontSizeToFit numberOfLines={3}>
        {big}
      </Text>
      {caption ? <Text style={[typography.body, styles.caption]}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
  overline: { color: colors.accent },
  big: { color: colors.primary, fontSize: 72, lineHeight: 90 },
  caption: { color: colors.text, fontSize: 20, lineHeight: 28 },
});
