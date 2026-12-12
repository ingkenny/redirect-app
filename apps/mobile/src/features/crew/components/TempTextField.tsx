// TEMPORARY labelled text input: Maria's design system has no TextField yet.
// Styled with her theme tokens; swap for her component when it lands.
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, minTouch, radius, spacing, typography } from '@/theme';

type Props = TextInputProps & { label: string };

export function TempTextField({ label, style, ...inputProps }: Props) {
  return (
    <View style={styles.wrapper}>
      <Text style={[typography.label, styles.label]}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textDim}
        selectionColor={colors.accent}
        style={[typography.body, styles.input, style]}
        {...inputProps}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { color: colors.textMuted },
  input: {
    minHeight: minTouch + 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: spacing.md,
  },
});
