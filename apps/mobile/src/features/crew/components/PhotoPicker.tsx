import type { UploadFile } from '@redirect/shared';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { colors, radius, spacing, typography } from '@/theme';

type Photo = UploadFile & { uri: string };
type Props = { value: Photo | null; onChange: (photo: Photo | null) => void };

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };

/** Optional photo: take one with the camera or pick from the gallery. */
export function PhotoPicker({ value, onChange }: Props) {
  const [error, setError] = useState<string | null>(null);

  const pick = async (source: 'camera' | 'library') => {
    setError(null);
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(`Allow ${source === 'camera' ? 'camera' : 'photo'} access in Settings to add a photo.`);
      return;
    }
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
    const asset = result.canceled ? null : result.assets[0];
    if (asset) onChange({ uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' });
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[typography.label, styles.label]}>Photo (optional)</Text>
      {value ? (
        <View style={styles.previewRow}>
          <Image source={{ uri: value.uri }} style={styles.preview} accessibilityLabel="Incident photo" />
          <Button title="Remove" variant="ghost" onPress={() => onChange(null)} />
        </View>
      ) : (
        <View style={styles.buttons}>
          <Button title="📷 Camera" variant="secondary" onPress={() => void pick('camera')} style={styles.flex} />
          <Button title="🖼️ Gallery" variant="secondary" onPress={() => void pick('library')} style={styles.flex} />
        </View>
      )}
      {error ? <Text style={[typography.caption, styles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { color: colors.textMuted },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  preview: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.surface },
  error: { color: colors.critical },
});
