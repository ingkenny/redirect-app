import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { DemoAccountPicker } from '@/features/crew/components/DemoAccountPicker';
import { TempTextField } from '@/features/crew/components/TempTextField';
import { isMockMode } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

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
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen scroll edges={['bottom']} style={styles.content}>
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

        {login.isError ? (
          <Text style={[typography.label, styles.error]}>{getErrorMessage(login.error)}</Text>
        ) : null}

        <Button
          title="Sign in"
          size="lg"
          fullWidth
          onPress={() => login.mutate()}
          loading={login.isPending}
          disabled={!canSubmit}
        />

        <View style={styles.divider} />

        <Text style={[typography.body, styles.hint]}>Got an invite code from your team lead?</Text>
        <Button title="Join with a code" variant="secondary" fullWidth onPress={() => router.push(routes.join)} />

        {isMockMode ? (
          <DemoAccountPicker
            onPick={(demoEmail) => {
              setEmail(demoEmail);
              setPassword('demo');
            }}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.lg, paddingTop: spacing.lg },
  error: { color: colors.critical },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  hint: { color: colors.textMuted, textAlign: 'center' },
});
