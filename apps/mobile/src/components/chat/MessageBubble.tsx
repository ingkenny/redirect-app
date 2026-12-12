import type { ChatMessage } from '@redirect/shared';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography, withAlpha } from '../../theme';

export type MessageBubbleProps = { message: ChatMessage };

export function MessageBubble({ message }: MessageBubbleProps) {
  const mine = message.role === 'user';
  return (
    <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}>
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        <Text style={[typography.body, { color: mine ? colors.onPrimary : colors.text }]}>{message.content}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginVertical: spacing.xs },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '82%', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: radius.sm },
  theirs: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: withAlpha(colors.accent, 0.4),
    borderBottomLeftRadius: radius.sm,
  },
});
