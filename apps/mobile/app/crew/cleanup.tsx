import * as Haptics from 'expo-haptics';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { VenueMap } from '@/components/map';
import { BeforeAfterPhotos } from '@/features/crew/components/BeforeAfterPhotos';
import { CleanupChecklist } from '@/features/crew/components/CleanupChecklist';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { useCleanupAssignment } from '@/features/crew/hooks/useCleanupAssignment';
import { useVenueData } from '@/features/crew/hooks/useVenueData';
import { cleanupStatusLabel, cleanupStatusTone } from '@/features/crew/utils/cleanup';
import { getErrorMessage } from '@/lib/errors';
import { colors, radius, spacing, typography, withAlpha } from '@/theme';

export default function CleanupScreen() {
  const { query, checklist, photo, done } = useCleanupAssignment();
  const { zones } = useVenueData();

  if (query.isPending) return <LoadingView label="Loading your cleanup zone…" />;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} title="Could not load cleanup" />;
  if (!query.data) {
    return <EmptyState emoji="🧹" title="No cleanup zone" message="You are not assigned to a cleanup zone. Ask your lead." />;
  }

  const { assignment, cleanup_zone, zone } = query.data;
  const finished = assignment.status === 'done' || assignment.status === 'verified';
  const allChecked = cleanup_zone.checklist.every((item) => assignment.checklist_state[item.id] === true);
  const hasAfter = assignment.after_photo_path !== null || assignment.after_photo_url !== null;
  const checkedCount = cleanup_zone.checklist.filter((i) => assignment.checklist_state[i.id]).length;

  // Every other zone dimmed, mine bright.
  const zoneColors = Object.fromEntries(
    zones.map((z) => [z.id, z.id === zone.id ? colors.primary : withAlpha(colors.textDim, 0.25)]),
  );

  const markDone = () =>
    done.mutate(undefined, {
      onSuccess: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
    });

  const error = checklist.error ?? photo.error ?? done.error;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} />}
    >
      <View style={styles.header}>
        <Text style={[typography.title, styles.text]}>{zone.name}</Text>
        <Badge label={cleanupStatusLabel[assignment.status]} tone={cleanupStatusTone[assignment.status]} dot />
      </View>

      <View style={styles.mapFrame}>
        <VenueMap pois={[]} zones={zones} zoneColors={zoneColors} style={styles.map} />
      </View>

      <Text style={[typography.label, styles.muted]}>
        Checklist · {checkedCount}/{cleanup_zone.checklist.length}
      </Text>
      <CleanupChecklist
        items={cleanup_zone.checklist}
        state={assignment.checklist_state}
        onChange={(state) => checklist.mutate(state)}
        disabled={finished}
      />

      <BeforeAfterPhotos
        beforeUrl={assignment.before_photo_url}
        afterUrl={assignment.after_photo_url}
        uploading={photo.isPending ? (photo.variables?.kind ?? null) : null}
        disabled={finished}
        onUpload={(kind, file) => photo.mutate({ kind, file })}
      />

      {error ? <Text style={[typography.body, styles.error]}>{getErrorMessage(error)}</Text> : null}

      {finished ? (
        <Text style={[typography.bodyStrong, styles.success]}>
          {assignment.status === 'verified' ? '✅ Verified by your lead. Thank you!' : '✅ Zone clean. Waiting for your lead to verify.'}
        </Text>
      ) : (
        <>
          <Button
            title="✨ Zone clean"
            size="lg"
            fullWidth
            disabled={!allChecked || !hasAfter}
            loading={done.isPending}
            onPress={markDone}
          />
          {!allChecked || !hasAfter ? (
            <Text style={[typography.caption, styles.muted]}>
              {!allChecked ? 'Tick every checklist item' : ''}
              {!allChecked && !hasAfter ? ' and add' : !hasAfter ? 'Add' : ''}
              {!hasAfter ? ' the "after" photo' : ''} to finish.
            </Text>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  text: { color: colors.text, flexShrink: 1 },
  mapFrame: { height: 200, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  map: { flex: 1 },
  muted: { color: colors.textMuted },
  error: { color: colors.critical },
  success: { color: colors.success, textAlign: 'center' },
});
