import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatView } from '@/components/chat/ChatView';
import { useAssistant } from '@/features/assistant/useAssistant';
import { colors } from '@/theme';

const SUGGESTIONS = ["What's my next task?", 'Who is my team lead?', 'Where is the nearest medic?'];
/** Height of the stack header above the chat (keyboard offset on iOS). */
const HEADER_HEIGHT = 56;

export default function AssistantScreen() {
  const { messages, send, loading } = useAssistant('crew');
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <ChatView
        messages={messages}
        onSend={(text) => void send(text)}
        loading={loading}
        placeholder="Ask about your shift, tasks or the venue…"
        suggestions={messages.length <= 1 ? SUGGESTIONS : undefined}
        keyboardOffset={Platform.OS === 'ios' ? insets.top + HEADER_HEIGHT : 0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
