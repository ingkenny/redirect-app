import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { format } from 'date-fns';
import { AccountButton } from '../../../components/AccountButton';
import { ArtistList } from '../../../components/ArtistList';
import { Button } from '../../../components/Button';
import { ParticleField } from '../../../components/ParticleField';
import { isMockMode } from '../../../lib/api';
import { useSession } from '../../../lib/session';
import { colors, spacing, typography } from '../../../theme';
import { useLineup, festivalDay } from '../hooks/useLineup';
import { useNow } from '../hooks/useNow';
import { useDemoSetPhase } from '../hooks/useDemoPhaseCycle';
import { FanHeader } from './FanHeader';

function countdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return [
    { v: d, l: 'days' },
    { v: h, l: 'hours' },
    { v: m, l: 'min' },
  ];
}

/** Shown instead of the tabs while the organizer is still setting up (phase 'setup'). */
export function SetupScreen({ onOpenMap }: { onOpenMap: () => void }) {
  const { event } = useSession();
  const now = useNow(10_000);
  const lineup = useLineup().data;
  const setPhase = useDemoSetPhase();

  // Headliners = the last act of each festival day.
  const headliners = useMemo(() => {
    if (!lineup) return [];
    const byDay = new Map<string, string>();
    for (const p of [...lineup.performances].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
      const name = lineup.artistsById[p.artist_id]?.name;
      if (name) byDay.set(festivalDay(p.starts_at), name);
    }
    return [...byDay.entries()].map(([day, name]) => ({ day, name }));
  }, [lineup]);

  const starts = event ? new Date(event.starts_at).getTime() : now;
  return (
    <View style={styles.root}>
      <ParticleField />
      <FanHeader title="Starts soon" right={<AccountButton subtitle="Signed in as festival-goer" />} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[typography.title, styles.center]}>Festival starts soon</Text>
        <View style={styles.row}>
          {countdown(starts - now).map((c) => (
            <View key={c.l} style={styles.unit}>
              <Text style={[typography.display, { color: colors.primary }]}>{String(c.v).padStart(2, '0')}</Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>{c.l.toUpperCase()}</Text>
            </View>
          ))}
        </View>
        {event ? <Text style={[typography.body, styles.center, { color: colors.textMuted }]}>{format(new Date(event.starts_at), 'EEE d MMM, HH:mm')}</Text> : null}

        {headliners.map((h, i) => (
          <View key={h.day} style={styles.day}>
            <Text style={[typography.caption, { color: colors.accent }]}>DAY {i + 1} · {format(new Date(`${h.day}T12:00:00`), 'EEE d MMM').toUpperCase()}</Text>
            <ArtistList names={[h.name]} size="lg" />
          </View>
        ))}

        <Button title="See the map" variant="secondary" size="lg" onPress={onOpenMap} fullWidth />
        {isMockMode ? <Button title="Back to live" variant="ghost" onPress={() => setPhase('live')} fullWidth /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  center: { textAlign: 'center', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl },
  unit: { alignItems: 'center' },
  day: { gap: spacing.xs },
});
