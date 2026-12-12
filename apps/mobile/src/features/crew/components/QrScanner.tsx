import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { colors, radius, spacing, typography } from '@/theme';

type Props = {
  title: string;
  /** Called once per scan; the scanner stays locked until `onRetry` is used. */
  onScanned: (data: string) => void;
  onClose: () => void;
  /** Shown under the viewfinder; while set, scanning is paused. */
  error?: string | null;
  busy?: boolean;
  onRetry?: () => void;
  /** Mock mode only: test without a printed QR code. */
  onSimulate?: () => void;
};

/** Full-screen QR camera. Scans one code, then waits (no repeated triggers on the same code). */
export function QrScanner({ title, onScanned, onClose, error, busy, onRetry, onSimulate }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const locked = useRef(false);

  const handleScan = ({ data }: BarcodeScanningResult) => {
    if (locked.current) return;
    locked.current = true;
    onScanned(data.trim());
  };

  const retry = () => {
    locked.current = false;
    onRetry?.();
  };

  const paused = busy || Boolean(error);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Button
          title="✕ Close"
          variant="secondary"
          onPress={onClose}
          accessibilityLabel="Close the scanner"
        />
        <Text style={[typography.heading, styles.title]} numberOfLines={2}>
          {title}
        </Text>
      </View>

      <View style={styles.viewfinder}>
        {!permission ? null : permission.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={paused ? undefined : handleScan}
          />
        ) : (
          <View style={styles.permission}>
            <Text style={[typography.body, styles.text]}>
              Camera access is needed to scan the QR code at your post.
            </Text>
            {permission.canAskAgain ? (
              <Button title="Allow camera" onPress={() => void requestPermission()} />
            ) : (
              <Text style={[typography.caption, styles.muted]}>
                Enable the camera for Expo Go in Settings.
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.footer}>
        {error ? (
          <>
            <Text style={[typography.bodyStrong, styles.error]}>{error}</Text>
            <Button title="Scan again" variant="secondary" fullWidth onPress={retry} />
          </>
        ) : (
          <Text style={[typography.body, styles.muted]}>
            {busy ? 'Checking you in…' : 'Point the camera at the QR code at your post.'}
          </Text>
        )}
        {onSimulate && !busy ? (
          <Button title="Simulate scan (mock)" variant="ghost" onPress={onSimulate} />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { color: colors.text, flex: 1 },
  viewfinder: {
    flex: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  permission: { padding: spacing.xl, gap: spacing.md, alignItems: 'center' },
  footer: { gap: spacing.sm, alignItems: 'center' },
  text: { color: colors.text, textAlign: 'center' },
  muted: { color: colors.textMuted, textAlign: 'center' },
  error: { color: colors.critical, textAlign: 'center' },
});
