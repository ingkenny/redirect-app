import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Overline } from '@/components/Overline';
import { getErrorMessage } from '@/lib/errors';
import { colors, spacing, typography } from '@/theme';
import { useShiftBriefing } from '../hooks/useShiftBriefing';

export function BriefingCard({ shiftId }: { shiftId: string }) {
  const briefing = useShiftBriefing(shiftId);

  return (
    <Card tone="info">
      <View style={styles.content}>
        <Overline color={colors.info}>✨ AI shift briefing</Overline>
        {briefing.isPending ? (
          <Text style={[typography.body, styles.muted]}>Preparing your briefing…</Text>
        ) : briefing.isError ? (
          <>
            <Text style={[typography.body, styles.muted]}>{getErrorMessage(briefing.error)}</Text>
            <Button title="Try again" variant="ghost" onPress={() => void briefing.refetch()} />
          </>
        ) : (
          <>
            {briefing.data.text.split('\n').map((line, i) => (
              <Text key={i} style={[typography.body, styles.line]}>
                {line}
              </Text>
            ))}
            <Button
              title="Refresh"
              variant="ghost"
              onPress={() => void briefing.refetch()}
              loading={briefing.isFetching}
            />
          </>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
  line: { color: colors.text },
  muted: { color: colors.textMuted },
});
