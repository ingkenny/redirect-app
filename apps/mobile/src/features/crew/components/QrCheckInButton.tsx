import type { CurrentShift } from '@redirect/shared';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Modal } from 'react-native';

import { Button } from '@/components/Button';
import { isMockMode } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useCheckIn } from '../hooks/useCheckIn';
import { QrScanner } from './QrScanner';

type Props = { current: CurrentShift; disabled?: boolean };

/** "Scan QR" next to Check in: opens the scanner full screen and checks in with the scanned post id. */
export function QrCheckInButton({ current, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const checkIn = useCheckIn(current.shift.id);
  const postId = current.post?.id ?? current.shift.post_poi_id;

  const close = () => {
    setOpen(false);
    setError(null);
  };

  const fail = (message: string) => {
    setError(message);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  };

  const handleScanned = (poiId: string) => {
    if (!postId) return fail('Your shift has no post to scan.');
    if (poiId !== postId) return fail('This QR is for another post.');
    checkIn.mutate(
      { type: 'in', scannedPoiId: poiId },
      {
        onSuccess: () => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
          close();
        },
        onError: (e) => fail(getErrorMessage(e)),
      },
    );
  };

  return (
    <>
      <Button title="📷 Scan QR" variant="secondary" size="lg" onPress={() => setOpen(true)} disabled={disabled} />
      <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
        <QrScanner
          title={current.post ? `Check in at ${current.post.name}` : 'Check in'}
          onScanned={handleScanned}
          onClose={close}
          error={error}
          busy={checkIn.isPending}
          onRetry={() => setError(null)}
          onSimulate={isMockMode && postId ? () => handleScanned(postId) : undefined}
        />
      </Modal>
    </>
  );
}
