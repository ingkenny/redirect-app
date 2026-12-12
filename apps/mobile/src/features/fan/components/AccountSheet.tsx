import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '../../../components/Button';
import { Overline } from '../../../components/Overline';
import { useSession } from '../../../lib/session';
import { colors, radius, spacing, typography } from '../../../theme';

export function AccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { signOut } = useSession();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close account" />
      <View style={styles.sheet}>
        <Text style={[typography.title, { color: colors.text }]}>Account</Text>
        <Overline>Echo Fields 2026</Overline>
        <Text style={[typography.body, { color: colors.textMuted }]}>Signed in as festival-goer</Text>
        <Button
          title="Switch to crew / Sign out"
          onPress={async () => {
            onClose();
            await signOut();
            router.replace('/');
          }}
        />
        <Button title="Cancel" variant="ghost" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
