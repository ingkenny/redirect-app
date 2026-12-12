import type { CleanupPhotoKind, UploadFile } from '@redirect/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';
import { pickPhoto } from '../utils/image';
import { PhotoSlot } from './PhotoSlot';

type Props = {
  beforeUrl: string | null;
  afterUrl: string | null;
  uploading: CleanupPhotoKind | null;
  disabled?: boolean;
  onUpload: (kind: CleanupPhotoKind, file: UploadFile) => void;
};

/** "Before" and "after" photos of the cleanup zone. */
export function BeforeAfterPhotos({ beforeUrl, afterUrl, uploading, disabled, onUpload }: Props) {
  const [error, setError] = useState<string | null>(null);

  const take = async (kind: CleanupPhotoKind, source: 'camera' | 'library') => {
    setError(null);
    const { photo, error: pickError } = await pickPhoto(source);
    if (pickError) setError(pickError);
    if (photo) onUpload(kind, photo);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {(['before', 'after'] as const).map((kind) => (
          <PhotoSlot
            key={kind}
            label={kind === 'before' ? 'Before' : 'After'}
            url={kind === 'before' ? beforeUrl : afterUrl}
            busy={uploading === kind}
            disabled={disabled}
            onTake={() => void take(kind, 'camera')}
            onPick={() => void take(kind, 'library')}
          />
        ))}
      </View>
      {error ? <Text style={[typography.caption, styles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  error: { color: colors.critical },
});
