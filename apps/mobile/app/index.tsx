import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TempButton } from '@/features/crew/components/TempButton';
import { tempColors } from '@/features/crew/components/tempTheme';
import { getErrorMessage } from '@/lib/errors';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';

export default function WelcomeScreen() {
  const { signInAnonymously } = useSession();

  // On success the root redirect sends the guest to the fan side.
  const enterAsFan = useMutation({ mutationFn: signInAnonymously });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Redirect</Text>
        <Text style={styles.subtitle}>Your festival, live.</Text>
      </View>

      <View style={styles.actions}>
        {enterAsFan.isError ? (
          <Text style={styles.error}>{getErrorMessage(enterAsFan.error)}</Text>
        ) : null}
        <TempButton
          title="I'm a festival-goer"
          onPress={() => enterAsFan.mutate()}
          loading={enterAsFan.isPending}
        />
        <TempButton
          title="I'm crew"
          variant="secondary"
          onPress={() => router.push(routes.login)}
          disabled={enterAsFan.isPending}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tempColors.background,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: { marginTop: 96, gap: 8 },
  title: { color: tempColors.text, fontSize: 44, fontWeight: '800' },
  subtitle: { color: tempColors.textMuted, fontSize: 18 },
  actions: { gap: 12, marginBottom: 24 },
  error: { color: tempColors.danger, fontSize: 15, textAlign: 'center' },
});
