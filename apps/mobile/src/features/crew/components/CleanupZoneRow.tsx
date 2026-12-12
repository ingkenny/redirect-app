import type { CleanupZoneProgress } from '@redirect/shared';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { colors, radius, spacing, typography } from '@/theme';
import { cleanupStatusLabel, cleanupStatusTone } from '../utils/cleanup';

type Props = { progress: CleanupZoneProgress; verifying: boolean; onVerify: () => void };

/** One cleanup zone for the lead: status, volunteers done, photos and Verify. */
export function CleanupZoneRow({ progress, verifying, onVerify }: Props) {
  const { cleanup_zone, zone, assignments } = progress;
  const doneCount = assignments.filter((a) => a.status === 'done' || a.status === 'verified').length;
  const photos = assignments.flatMap((a) =>
    [a.before_photo_url && { key: `${a.id}-b`, url: a.before_photo_url, label: 'Before' }, a.after_photo_url && { key: `${a.id}-a`, url: a.after_photo_url, label: 'After' }].filter(
      (p): p is { key: string; url: string; label: string } => Boolean(p),
    ),
  );

  return (
    <Card tone={cleanup_zone.status === 'done' ? 'warning' : undefined}>
      <View style={styles.header}>
        <Text style={[typography.heading, styles.text]}>{zone.name}</Text>
        <Badge label={cleanupStatusLabel[cleanup_zone.status]} tone={cleanupStatusTone[cleanup_zone.status]} dot />
      </View>
      <Text style={[typography.caption, styles.muted]}>
        {doneCount}/{assignments.length} volunteers done · {cleanup_zone.required_volunteers} needed
      </Text>
      {photos.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.photos}>
          {photos.map((p) => (
            <View key={p.key} style={styles.photo}>
              <Image source={{ uri: p.url }} style={styles.image} accessibilityLabel={`${p.label} photo`} />
              <Text style={[typography.caption, styles.muted]}>{p.label}</Text>
            </View>
          ))}
        </ScrollView>
      ) : null}
      {cleanup_zone.status === 'done' ? (
        <Button title="✅ Verify" variant="primary" fullWidth loading={verifying} onPress={onVerify} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  text: { color: colors.text, flexShrink: 1 },
  muted: { color: colors.textMuted },
  scroll: { flexGrow: 0 },
  photos: { alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.sm },
  photo: { alignItems: 'center', gap: spacing.xxs },
  image: { width: 88, height: 88, borderRadius: radius.md, backgroundColor: colors.surface },
});
