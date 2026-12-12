// Full-screen loading / error cover shown by the root layout while the session is not ready.
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useSession } from '@/lib/session';
import { TempButton } from './TempButton';
import { tempColors } from './tempTheme';

export function SessionStatusOverlay() {
  const { status, errorMessage, retry, signOut } = useSession();

  if (status === 'ready') return null;

  return (
    <View style={styles.overlay}>
      {status === 'loading' ? (
        <ActivityIndicator size="large" color={tempColors.primary} />
      ) : (
        <View style={styles.error}>
          <Text style={styles.title}>Could not load the festival</Text>
          <Text style={styles.message}>{errorMessage}</Text>
          <TempButton title="Try again" onPress={retry} />
          <TempButton title="Sign out" variant="secondary" onPress={() => void signOut()} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: tempColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  error: { alignSelf: 'stretch', gap: 12 },
  title: { color: tempColors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  message: { color: tempColors.textMuted, fontSize: 16, textAlign: 'center', marginBottom: 8 },
});
