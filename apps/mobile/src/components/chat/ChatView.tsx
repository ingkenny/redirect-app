import type { ChatMessage } from '@redirect/shared';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, minTouch, radius, spacing, typography, withAlpha } from '../../theme';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

export type ChatViewProps = {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  loading: boolean;
  placeholder?: string;
  suggestions?: string[];
  /** Extra offset for KeyboardAvoidingView (e.g. header height). */
  keyboardOffset?: number;
};

export function ChatView({
  messages,
  onSend,
  loading,
  placeholder = 'Ask anything…',
  suggestions,
  keyboardOffset = 0,
}: ChatViewProps) {
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, loading]);

  const send = (value: string) => {
    const v = value.trim();
    if (!v || loading) return;
    onSend(v);
    setText('');
  };

  const canSend = text.trim().length > 0 && !loading;

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={keyboardOffset}
    >
      <FlatList
        ref={listRef}
        style={styles.fill}
        data={messages}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => <MessageBubble message={item} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={loading ? <TypingIndicator /> : undefined}
      />

      {suggestions && suggestions.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.noGrow}
          contentContainerStyle={styles.chips}
        >
          {suggestions.map((s) => (
            <Pressable
              key={s}
              onPress={() => send(s)}
              disabled={loading}
              style={({ pressed }) => [styles.chip, pressed && styles.chipPressed, loading && styles.disabled]}
              accessibilityRole="button"
            >
              <Text style={[typography.label, { color: colors.text }]}>{s}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.textDim}
          style={[typography.body, styles.input]}
          multiline
          returnKeyType="send"
          submitBehavior="submit"
          onSubmitEditing={() => send(text)}
        />
        <Pressable
          onPress={() => send(text)}
          disabled={!canSend}
          style={({ pressed }) => [styles.sendBtn, !canSend && styles.disabled, pressed && styles.sendPressed]}
          accessibilityRole="button"
          accessibilityLabel="Send"
        >
          <Text style={[typography.buttonLabel, { color: colors.onPrimary }]}>↑</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  noGrow: { flexGrow: 0 },
  list: { padding: spacing.lg, paddingBottom: spacing.md },
  chips: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: withAlpha(colors.accent, 0.12),
  },
  chipPressed: { backgroundColor: withAlpha(colors.accent, 0.3) },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: minTouch,
    maxHeight: 120,
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  sendBtn: {
    width: minTouch,
    height: minTouch,
    borderRadius: minTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  sendPressed: { backgroundColor: colors.primaryPressed },
  disabled: { opacity: 0.4 },
});
