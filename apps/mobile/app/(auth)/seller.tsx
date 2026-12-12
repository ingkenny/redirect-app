import { StyleSheet, Text, View } from 'react-native';

import { AccountButton } from '@/components/AccountButton';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

/** Sellers run their stands and offers on the web dashboard; the mobile app only tells them so. */
export default function SellerScreen() {
  const { user, signOut } = useSession();
  return (
    <Screen>
      <View style={styles.top}>
        <AccountButton subtitle={`Signed in as ${user?.email ?? 'seller'} · seller`} />
      </View>
      <View style={styles.body}>
        <Text style={styles.emoji}>🛍️</Text>
        <Text style={[typography.title, styles.text]}>Sellers use the web dashboard</Text>
        <Text style={[typography.body, styles.muted]}>
          Manage your stand and offers from the organizer dashboard on a laptop or tablet.
        </Text>
        <Button title="Sign out" variant="secondary" onPress={() => void signOut()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'flex-end', marginRight: 64 },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  emoji: { fontSize: 56, lineHeight: 68 },
  text: { color: colors.text, textAlign: 'center' },
  muted: { color: colors.textMuted, textAlign: 'center' },
});
