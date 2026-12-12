import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DemoAccountPicker } from '@/features/crew/components/DemoAccountPicker';
import { TempButton } from '@/features/crew/components/TempButton';
import { TempTextField } from '@/features/crew/components/TempTextField';
import { tempColors } from '@/features/crew/components/tempTheme';
import { isMockMode } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // On success the root redirect sends the user to crew (or to join if they have no membership).
  const login = useMutation({
    mutationFn: () => signIn(email, password),
  });

  const canSubmit = email.trim().length > 0 && password.length > 0 && !login.isPending;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TempTextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <TempTextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => canSubmit && login.mutate()}
        />

        {login.isError ? <Text style={styles.error}>{getErrorMessage(login.error)}</Text> : null}

        <TempButton
          title="Sign in"
          onPress={() => login.mutate()}
          loading={login.isPending}
          disabled={!canSubmit}
        />

        <View style={styles.divider} />

        <Text style={styles.hint}>Got an invite code from your team lead?</Text>
        <TempButton title="Join with a code" variant="secondary" onPress={() => router.push(routes.join)} />

        {isMockMode ? (
          <DemoAccountPicker
            onPick={(demoEmail) => {
              setEmail(demoEmail);
              setPassword('demo');
            }}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 24, gap: 16 },
  error: { color: tempColors.danger, fontSize: 15 },
  divider: { height: 1, backgroundColor: tempColors.border, marginVertical: 8 },
  hint: { color: tempColors.textMuted, fontSize: 15, textAlign: 'center' },
});
