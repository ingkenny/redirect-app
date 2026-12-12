import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { Badge } from '../../../src/components/Badge';
import { Card } from '../../../src/components/Card';
import { EmptyState } from '../../../src/components/EmptyState';
import { FanHeader } from '../../../src/features/fan/components/FanHeader';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { useRecaps } from '../../../src/features/fan/hooks/useRecap';
import { colors, spacing, typography } from '../../../src/theme';

export default function RecapListScreen() {
  const { data, isLoading, error, refetch } = useRecaps();

  return (
    <View style={styles.root}>
      <FanHeader title="Last night" overline="Recap" />
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(r) => r.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState emoji="🌙" title="No recap yet" message="The night's story drops here the morning after." />}
          renderItem={({ item, index }) => (
            <Card glow={index === 0} onPress={() => router.push({ pathname: '/fan/recap/[day]', params: { day: item.day } })}>
              <View style={styles.top}>
                <Text style={[typography.overline, { color: colors.primary }]}>{format(new Date(`${item.day}T12:00:00`), 'EEEE d MMM')}</Text>
                {index === 0 ? <Badge label="New" tone="success" dot /> : null}
              </View>
              <Text style={[typography.title, { color: colors.text }]}>{item.title}</Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>▶ {item.slides.length + 3} slides · tap to watch</Text>
            </Card>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md, flexGrow: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
});
