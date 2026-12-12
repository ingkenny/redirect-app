import { formatTime, type CurrentShift } from '@redirect/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { getErrorMessage } from '@/lib/errors';
import { colors, spacing, typography } from '@/theme';
import { useCheckIn } from '../hooks/useCheckIn';

type Props = { current: CurrentShift; canCheckIn: boolean };

/** Manual check-in / check-out. QR check-in (step 7) will reuse useCheckIn with the scanned poi id. */
export function CheckInControl({ current, canCheckIn }: Props) {
  const { assignment, shift } = current;
  const checkIn = useCheckIn(shift.id);

  const checkedIn = assignment.checked_in_at !== null && assignment.checked_out_at === null;
  const checkedOut = assignment.checked_out_at !== null;

  return (
    <View style={styles.wrap}>
      {checkedIn ? (
        <View style={styles.row}>
          <Badge label={`Checked in ${formatTime(assignment.checked_in_at!)}`} tone="success" dot />
          <Button
            title="Check out"
            variant="ghost"
            onPress={() => checkIn.mutate({ type: 'out' })}
            loading={checkIn.isPending}
          />
        </View>
      ) : checkedOut ? (
        <Badge label={`Checked out ${formatTime(assignment.checked_out_at!)}`} tone="neutral" />
      ) : (
        <Button
          title="Check in"
          size="lg"
          fullWidth
          onPress={() => checkIn.mutate({ type: 'in' })}
          loading={checkIn.isPending}
          disabled={!canCheckIn}
        />
      )}
      {!checkedIn && !checkedOut && !canCheckIn ? (
        <Text style={[typography.caption, styles.muted]}>Check-in opens when your shift starts.</Text>
      ) : null}
      {checkIn.isError ? (
        <Text style={[typography.label, styles.error]}>{getErrorMessage(checkIn.error)}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  muted: { color: colors.textDim },
  error: { color: colors.critical },
});
