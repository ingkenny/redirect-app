import { StyleSheet, Text, View } from 'react-native';
import { Card } from '../../../components/Card';
import { Overline } from '../../../components/Overline';
import { colors, spacing, typography, withAlpha } from '../../../theme';

export type ClashWarningProps = {
  /** Names of the two (or more) artists that overlap. */
  names: string[];
  /** e.g. "22:00–22:30" */
  overlap: string;
};

/** Magenta-bordered card shown between two favorite sets that overlap. */
export function ClashWarning({ names, overlap }: ClashWarningProps) {
  return (
    <Card style={styles.card} accessibilityLabel={`Clash: ${names.join(' and ')} overlap ${overlap}`}>
      <View style={styles.row}>
        <Text style={styles.icon}>⚡</Text>
        <View style={styles.text}>
          <Overline color={colors.accent}>Clash</Overline>
          <Text style={[typography.body, { color: colors.text }]}>
            {names.join(' & ')} overlap {overlap}. Pick one or catch half of each.
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderColor: colors.accent, borderWidth: 2, backgroundColor: withAlpha(colors.accent, 0.08), paddingVertical: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { fontSize: 24 },
  text: { flex: 1, gap: 2 },
});
