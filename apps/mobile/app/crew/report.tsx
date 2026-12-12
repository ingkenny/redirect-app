import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { IncidentForm } from '@/features/crew/components/IncidentForm';
import { useReportIncident } from '@/features/crew/hooks/useReportIncident';
import { getErrorMessage } from '@/lib/errors';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';
import { colors, spacing } from '@/theme';

const BACK_AFTER_MS = 1800;

export default function ReportScreen() {
  const { eventId } = useSession();
  const report = useReportIncident();
  // Remount the form on every visit so it starts empty.
  const [formKey, setFormKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      report.reset();
      setFormKey((k) => k + 1);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  if (!eventId) {
    return <EmptyState emoji="🎟️" title="No event" message="Join an event before reporting incidents." />;
  }

  if (report.isSuccess) {
    return (
      <EmptyState
        emoji="✅"
        title="Report sent"
        message="Thanks! The AI triage is routing it to the right team. Taking you back to Now…"
        actionLabel="Back to Now"
        onAction={() => router.navigate(routes.crewHome)}
      />
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <IncidentForm
          key={formKey}
          submitting={report.isPending}
          submitError={report.isError ? getErrorMessage(report.error) : null}
          onSubmit={(input, photo) =>
            report.mutate(
              { input, photo },
              { onSuccess: () => setTimeout(() => router.navigate(routes.crewHome), BACK_AFTER_MS) },
            )
          }
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
});
