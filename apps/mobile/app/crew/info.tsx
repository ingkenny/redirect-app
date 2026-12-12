import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Overline } from '@/components/Overline';
import { ContactRow } from '@/features/crew/components/ContactRow';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { InfoPageCard } from '@/features/crew/components/InfoPageCard';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { useCrewInfo } from '@/features/crew/hooks/useCrewInfo';
import { colors, spacing } from '@/theme';

export default function InfoScreen() {
  const { pages, contacts } = useCrewInfo();
  const refresh = () => {
    void pages.refetch();
    void contacts.refetch();
  };

  if (pages.isPending && contacts.isPending) return <LoadingView label="Loading crew info…" />;
  // Only a full error when nothing is cached (offline with a warm cache still shows data).
  if (pages.isError && contacts.isError && !pages.data && !contacts.data) {
    return <ErrorView error={pages.error} onRetry={refresh} title="Could not load crew info" />;
  }

  const contactList = contacts.data ?? [];
  const pageList = pages.data ?? [];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={pages.isRefetching} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <Button title="💬 Ask the crew assistant" variant="secondary" fullWidth onPress={() => router.push('/crew/assistant')} />

      <Overline color={colors.textMuted}>Useful contacts</Overline>
      {contactList.length ? (
        <View>
          {contactList.map((c) => (
            <ContactRow key={c.id} contact={c} />
          ))}
        </View>
      ) : (
        <EmptyState emoji="📇" title="No contacts" message="Your organizers have not added contacts yet." />
      )}

      <Overline color={colors.textMuted}>Crew info</Overline>
      {pageList.length ? (
        pageList.map((p) => <InfoPageCard key={p.id} page={p} />)
      ) : (
        <EmptyState emoji="📄" title="No info pages" message="Crew guides will show up here." />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
});
