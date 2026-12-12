import { useEffect, useRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatView } from '../../src/components/chat/ChatView';
import { useAssistant } from '../../src/features/assistant/useAssistant';
import { ParticleField } from '../../src/components/ParticleField';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { PLAN_CHIP, usePlanPrompt } from '../../src/features/fan/hooks/usePlanPrompt';
import { colors, hitSlop, minTouch, typography } from '../../src/theme';

const SUGGESTIONS = [PLAN_CHIP, "What's playing now?", 'Nearest water?', 'Where can I eat?', 'Where are the toilets?'];

export default function FanAssistantScreen() {
  const { messages, send, loading, reset } = useAssistant('fan');

  const { plan } = useLocalSearchParams<{ plan?: string }>();
  const { build, ready } = usePlanPrompt();
  const autoSent = useRef(false);
  useEffect(() => {
    if (plan !== '1' || !ready || autoSent.current) return;
    autoSent.current = true;
    void send(build());
  }, [plan, ready, build, send]);
  const onSend = (t: string) => void send(t === PLAN_CHIP ? build() : t);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/fan/lineup'));

  return (
    <View style={styles.root}>
      <ParticleField />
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
          onSend={onSend}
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
