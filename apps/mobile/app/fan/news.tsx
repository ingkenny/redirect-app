import Animated from 'react-native-reanimated';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Alert, AlertPriority } from '@redirect/shared';
import { Badge } from '../../src/components/Badge';
import { Card } from '../../src/components/Card';
import { EmptyState } from '../../src/components/EmptyState';
import { ParticleField } from '../../src/components/ParticleField';
import { StaggerItem } from '../../src/components/StaggerItem';
import { isMockMode } from '../../src/lib/api';
import { useCollapsingHeader } from '../../src/features/fan/hooks/useCollapsingHeader';
import { FanHeader } from '../../src/features/fan/components/FanHeader';
import { LoadState } from '../../src/features/fan/components/LoadState';
import { useNow } from '../../src/features/fan/hooks/useNow';
import { usePublicAlerts } from '../../src/features/fan/hooks/usePublicAlerts';
import { relativeTime } from '../../src/features/fan/relativeTime';
import { colors, spacing, typography, type Tone } from '../../src/theme';

const priorityTone: Record<AlertPriority, Tone> = { info: 'info', warning: 'warning', critical: 'critical' };
const priorityLabel: Record<AlertPriority, string> = { info: 'Info', warning: 'Heads up', critical: 'Important' };

export default function NewsScreen() {
  const { data, liveIds, isLoading, error, refetch } = usePublicAlerts();
  const now = useNow(15_000);
  const header = useCollapsingHeader();
  const hour = new Date(now).getHours();
  const showHome = isMockMode || hour >= 20 || hour < 6;

  return (
    <View style={styles.root}>
      <ParticleField scrollY={header.scrollY} />
      <FanHeader title="News" right={<Badge label="Live" tone="success" dot />} collapse={header} />
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <Animated.FlatList
          onScroll={header.scrollHandler}
          scrollEventThrottle={16}
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={showHome ? <HomeCard /> : undefined}
          ListEmptyComponent={<EmptyState emoji="📣" title="All quiet" message="Festival news and changes show up here live." />}
          renderItem={({ item, index }) => (
            <StaggerItem index={index}>
              <AlertCard alert={item} isNew={liveIds.has(item.id)} now={now} />
            </StaggerItem>
          )}
        />
      )}
    </View>
  );
}

function HomeCard() {
  return (
    <View style={styles.home}>
      <Card onPress={() => router.push('/fan/leaving')} accessibilityLabel="Fastest exit and live queues">
        <Text style={[typography.heading, { color: colors.text }]}>🚪 Heading home? See the fastest exit and live queues</Text>
      </Card>
    </View>
  );
}

function AlertCard({ alert, isNew, now }: { alert: Alert; isNew: boolean; now: number }) {
  const tone = priorityTone[alert.priority];
  return (
    <Card tone={alert.priority === 'critical' ? 'critical' : undefined} glow={isNew && alert.priority !== 'critical'}>
      <View style={styles.top}>
        <Badge label={priorityLabel[alert.priority]} tone={tone} dot />
        {isNew ? <Badge label="New" tone="success" /> : null}
        <Text style={[typography.caption, styles.time]}>{relativeTime(alert.created_at, now)}</Text>
      </View>
      <Text style={[typography.heading, { color: colors.text }]}>{alert.title}</Text>
      <Text style={[typography.body, { color: colors.textMuted }]}>{alert.body}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md, flexGrow: 1 },
  home: { marginBottom: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  time: { marginLeft: 'auto', color: colors.textDim },
});
