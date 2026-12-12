// PLACEHOLDER until step 5: shows the session so sign-in and redirects can be tested.
import { useMutation } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TempButton } from '@/features/crew/components/TempButton';
import { tempColors } from '@/features/crew/components/tempTheme';
import { useEventPhase } from '@/lib/phase';
import { useSession } from '@/lib/session';

export default function NowScreen() {
  const { user, membership, event, signOut } = useSession();
  const phase = useEventPhase();
  const logout = useMutation({ mutationFn: signOut });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.info}>
        <Text style={styles.title}>{event?.name ?? 'Festival'}</Text>
        <Text style={styles.line}>Signed in as {user?.email ?? 'guest crew'}</Text>
        <Text style={styles.line}>Role: {membership?.role ?? '-'}</Text>
        <Text style={styles.line}>Phase: {phase}</Text>
      </View>
      <TempButton title="Sign out" variant="secondary" onPress={() => logout.mutate()} loading={logout.isPending} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: tempColors.background, padding: 24, justifyContent: 'space-between' },
  info: { gap: 8, marginTop: 24 },
  title: { color: tempColors.text, fontSize: 28, fontWeight: '700' },
  line: { color: tempColors.textMuted, fontSize: 17 },
});
