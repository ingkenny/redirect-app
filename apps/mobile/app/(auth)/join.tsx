import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { TempButton } from '@/features/crew/components/TempButton';
import { TempTextField } from '@/features/crew/components/TempTextField';
import { tempColors } from '@/features/crew/components/tempTheme';
import { isMockMode } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';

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
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>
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

        {join.isError ? <Text style={styles.error}>{getErrorMessage(join.error)}</Text> : null}

        <TempButton title="Join crew" onPress={() => join.mutate()} loading={join.isPending} disabled={!canSubmit} />

        {isMockMode ? <Text style={styles.hint}>Demo codes: {DEMO_CODES}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 24, gap: 16 },
  intro: { color: tempColors.textMuted, fontSize: 16, lineHeight: 22 },
  error: { color: tempColors.danger, fontSize: 15 },
  hint: { color: tempColors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 8 },
});
