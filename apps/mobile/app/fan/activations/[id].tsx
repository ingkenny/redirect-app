import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { formatRange } from '@redirect/shared';
import { Badge } from '../../../src/components/Badge';
import { Button } from '../../../src/components/Button';
import { Card } from '../../../src/components/Card';
import { EmptyState } from '../../../src/components/EmptyState';
import { Overline } from '../../../src/components/Overline';
import { QueueMeter } from '../../../src/components/QueueMeter';
import { FanHeader } from '../../../src/features/fan/components/FanHeader';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { activationState, useActivations } from '../../../src/features/fan/hooks/useActivations';
import { useNow } from '../../../src/features/fan/hooks/useNow';
import { colors, radius, spacing, typography } from '../../../src/theme';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/fan/activations');
}

export default function ActivationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const { data, isLoading, error, refetch } = useActivations(now);
  const a = data?.find((x) => x.id === id);
  const state = a ? activationState(a, now) : undefined;
  const back = <Button title="‹" variant="ghost" onPress={goBack} accessibilityLabel="Back" />;

  return (
    <View style={styles.root}>
      <FanHeader title={a?.brand ?? 'Activation'} overline="Activations" left={back} />
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : !a ? (
        <EmptyState emoji="🎁" title="Activation not found" actionLabel="Back" onAction={goBack} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {a.image_url ? (
            <Image source={{ uri: a.image_url }} style={styles.image} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
          ) : null}
          <Overline>{a.brand}</Overline>
          <Text style={[typography.display, { color: colors.text }]}>{a.title.toUpperCase()}</Text>
          <View style={styles.row}>
            {state === 'live' ? <Badge label="Open now" tone="success" dot /> : state === 'done' ? <Badge label="Ended" /> : <Badge label="Coming up" tone="info" />}
            <Text style={[typography.body, { color: colors.textMuted }]}>{formatRange(a)}</Text>
          </View>
          {a.description ? <Text style={[typography.body, { color: colors.textMuted }]}>{a.description}</Text> : null}

          {state !== 'done' ? (
            <Card glow={a.queue_level === 'low'}>
              <Overline>Queue right now</Overline>
              <QueueMeter level={a.queue_level} size="lg" style={styles.meter} />
            </Card>
          ) : null}

          {a.poi_id ? (
            <Button
              title="Show on map"
              size="lg"
              onPress={() => router.push({ pathname: '/fan/map', params: { poi: a.poi_id! } })}
            />
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  meter: { marginTop: spacing.sm },
});
