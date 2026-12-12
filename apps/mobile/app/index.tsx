import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TempButton } from '@/features/crew/components/TempButton';
import { routes } from '@/lib/routes';

export default function WelcomeScreen() {
  const onCrewPress = () => {
    router.push(routes.login);
  };

  const onFanPress = () => {
    // TODO(step 2): call signInAnonymously from useSession() before navigating,
    // once @redirect/shared exposes createRedirectApi.
    router.replace(routes.fanHome);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Redirect</Text>
        <Text style={styles.subtitle}>Your festival, live.</Text>
      </View>

      <View style={styles.actions}>
        <TempButton title="I'm a festival-goer" onPress={onFanPress} />
        <TempButton title="I'm crew" variant="secondary" onPress={onCrewPress} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0B0F',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: { marginTop: 96, gap: 8 },
  title: { color: '#FFFFFF', fontSize: 44, fontWeight: '800' },
  subtitle: { color: '#A1A1AA', fontSize: 18 },
  actions: { gap: 12, marginBottom: 24 },
});
