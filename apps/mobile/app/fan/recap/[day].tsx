import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { format } from 'date-fns';
import { EmptyState } from '../../../src/components/EmptyState';
import { GradientBackground } from '../../../src/components/GradientBackground';
import { Overline } from '../../../src/components/Overline';
import { StoryPlayer, type StorySlide } from '../../../src/components/stories/StoryPlayer';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { RecapMomentSlide } from '../../../src/features/fan/components/RecapMomentSlide';
import { RecapStatsSlide } from '../../../src/features/fan/components/RecapStatsSlide';
import { useRecapDay } from '../../../src/features/fan/hooks/useRecap';
import { colors, spacing, typography } from '../../../src/theme';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/fan/recap');
}

export default function RecapStoryScreen() {
  const { day = '' } = useLocalSearchParams<{ day: string }>();
  const { data, isLoading, error, refetch } = useRecapDay(day);

  const slides = useMemo<StorySlide[]>(() => {
    const published = data?.recap;
    if (!published) return [];
    const dateLabel = format(new Date(`${day}T12:00:00`), 'EEEE d MMMM');
    const list: StorySlide[] = [
      {
        key: 'cover',
        durationMs: 4000,
        render: () => (
          <GradientBackground variant="sunset" animated style={styles.center}>
            <Overline color={colors.text}>{`Echo Fields 2026 · ${dateLabel}`}</Overline>
            <Text style={[typography.display, styles.cover]}>{published.recap.title.toUpperCase()}</Text>
          </GradientBackground>
        ),
      },
      ...published.slides.map((d) => ({
        key: d.moment.id,
        render: () => <RecapMomentSlide detail={d} />,
      })),
    ];
    if (data.stats) {
      const stats = data.stats;
      list.push({ key: 'stats', render: () => <RecapStatsSlide stats={stats} /> });
    }
    list.push({
      key: 'closing',
      durationMs: 4000,
      render: () => (
        <GradientBackground variant="night" style={styles.center}>
          <Text style={styles.moon}>🌙</Text>
          <Text style={[typography.display, styles.cover]}>SEE YOU TONIGHT</Text>
          <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center' }]}>Gates open at 18:00 · Echo Fields 2026</Text>
        </GradientBackground>
      ),
    });
    return list;
  }, [data, day]);

  if (!data) {
    return (
      <View style={styles.root}>
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      </View>
    );
  }
  if (!data.recap) {
    return (
      <View style={styles.root}>
        <EmptyState emoji="🌙" title="Recap not out yet" actionLabel="Back" onAction={close} />
      </View>
    );
  }
  return <StoryPlayer slides={slides} onClose={close} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, gap: spacing.lg },
  cover: { color: colors.text, fontSize: 56, lineHeight: 70, paddingTop: 4, textAlign: 'center' },
  moon: { fontSize: 72 },
});
