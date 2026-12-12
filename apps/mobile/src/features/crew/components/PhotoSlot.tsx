import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { colors, radius, spacing, typography } from '@/theme';

type Props = {
  label: string;
  url: string | null;
  busy?: boolean;
  disabled?: boolean;
  onTake: () => void;
  onPick: () => void;
};

/** One photo slot ("before" / "after"): preview plus camera / gallery buttons. */
export function PhotoSlot({ label, url, busy, disabled, onTake, onPick }: Props) {
  return (
    <View style={styles.slot}>
      <Text style={[typography.label, styles.label]}>{label}</Text>
      <View style={styles.frame}>
        {url ? (
          <Image source={{ uri: url }} style={styles.image} accessibilityLabel={`${label} photo`} />
        ) : (
          <Text style={[typography.caption, styles.empty]}>No photo yet</Text>
        )}
      </View>
      {disabled ? null : (
        <View style={styles.buttons}>
          <Button title={url ? '📷 Retake' : '📷 Camera'} variant="secondary" loading={busy} onPress={onTake} style={styles.flex} />
          <Button title="🖼️" variant="ghost" onPress={onPick} accessibilityLabel={`${label} from gallery`} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, gap: spacing.xs },
  label: { color: colors.textMuted },
  frame: {
    aspectRatio: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  empty: { color: colors.textDim },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
});
