import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatView } from '../../src/components/chat/ChatView';
import { useAssistant } from '../../src/features/assistant/useAssistant';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { colors, hitSlop, minTouch, typography } from '../../src/theme';

const SUGGESTIONS = ["What's playing now?", 'Nearest water?', 'Where can I eat?', 'Where are the toilets?'];

export default function FanAssistantScreen() {
  const { messages, send, loading, reset } = useAssistant('fan');

  const back = () => (router.canGoBack() ? router.back() : router.replace('/(fan)/lineup'));

  return (
    <View style={styles.root}>
      <FanHeader
        overline="Festival guide"
        title="Ask Redirect"
        left={
          <Pressable onPress={back} hitSlop={hitSlop} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={[typography.heading, { color: colors.text }]}>←</Text>
          </Pressable>
        }
        right={
          <Pressable onPress={reset} hitSlop={hitSlop} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="New chat">
            <Text style={[typography.label, { color: colors.textMuted }]}>Clear</Text>
          </Pressable>
        }
      />
      <SafeAreaView edges={['bottom']} style={styles.root}>
        <ChatView
          messages={messages}
          onSend={(t) => void send(t)}
          loading={loading}
          placeholder="Ask about sets, food, water, exits…"
          suggestions={messages.length <= 1 ? SUGGESTIONS : SUGGESTIONS.slice(0, 2)}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  iconBtn: { minWidth: minTouch, minHeight: minTouch, alignItems: 'center', justifyContent: 'center' },
});
