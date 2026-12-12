import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TempTextField } from '@/features/crew/components/TempTextField';
import { isMockMode } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

const DEMO_CODES = 'ECHO-LEAD, ECHO-STAFF, ECHO-VOL';

export default function JoinScreen() {
  const { user, signInAnonymously, joinEvent, signOut } = useSession();
  const [code, setCode] = useState('');

  // Volunteers may not have an account: start a guest session, then redeem the code on it.
  // On success the root redirect sends them to the crew home.
  const join = useMutation({
    mutationFn: async () => {
      const createdGuest = user === null;
      if (createdGuest) await signInAnonymously();
      try {
        await joinEvent(code);
      } catch (error) {
        // Don't leave a half-finished guest session behind (it would count as a festival-goer).
        if (createdGuest) await signOut().catch(() => undefined);
        throw error;
      }
    },
  });

  const canSubmit = code.trim().length > 0 && !join.isPending;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen scroll edges={['bottom']} style={styles.content}>
        <Text style={[typography.body, styles.intro]}>
          Enter the invite code from your team lead. It sets your role and team for this festival.
        </Text>

        <TempTextField
          label="Invite code"
          value={code}
          onChangeText={setCode}
          placeholder="ECHO-XXXX"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => canSubmit && join.mutate()}
        />

        {join.isError ? (
          <Text style={[typography.label, styles.error]}>{getErrorMessage(join.error)}</Text>
        ) : null}

        <Button
          title="Join crew"
          size="lg"
          fullWidth
          onPress={() => join.mutate()}
          loading={join.isPending}
          disabled={!canSubmit}
        />

        {isMockMode ? (
          <Text style={[typography.caption, styles.hint]}>Demo codes: {DEMO_CODES}</Text>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.lg, paddingTop: spacing.lg },
  intro: { color: colors.textMuted },
  error: { color: colors.critical },
  hint: { color: colors.textDim, textAlign: 'center' },
});
