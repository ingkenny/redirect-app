import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '../lib/session';
import { colors, radius, spacing, typography } from '../theme';
import { Button } from './Button';
import { Overline } from './Overline';

export type AccountButtonProps = {
  /** e.g. "Signed in as festival-goer" */
  subtitle?: string;
};

export function AccountButton({ subtitle }: AccountButtonProps) {
  const { signOut } = useSession();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable style={styles.button} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Account">
        <Text style={styles.icon}>👤</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close account" />
        <View style={styles.sheet}>
          <Text style={[typography.title, { color: colors.text }]}>Account</Text>
          <Overline>Echo Fields 2026</Overline>
          {subtitle ? <Text style={[typography.body, { color: colors.textMuted }]}>{subtitle}</Text> : null}
          <Button
            title="Switch to crew / Sign out"
            onPress={async () => {
              close();
              await signOut();
              router.replace('/');
            }}
          />
          <Button title="Cancel" variant="ghost" onPress={close} />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  icon: { fontSize: 18 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
});
