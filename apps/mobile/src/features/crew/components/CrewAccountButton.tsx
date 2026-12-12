import { StyleSheet, View } from 'react-native';

import { AccountButton } from '@/components/AccountButton';
import { useSession } from '@/lib/session';

/** Maria's AccountButton for crew headers, kept clear of the Expo Go gear in the top-right corner. */
export function CrewAccountButton() {
  const { user, membership } = useSession();
  return (
    <View style={styles.wrap}>
      <AccountButton subtitle={`Signed in as ${user?.email ?? 'guest'} · ${membership?.role ?? 'crew'}`} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginRight: 64 },
});
