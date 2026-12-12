import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { format } from 'date-fns';
import type { RecapSlideDetail } from '@redirect/shared';
import { StageTag } from '../../../components/StageTag';
import { colors, spacing, typography } from '../../../theme';

/** Full-bleed photo, time + stage, AI caption over a bottom gradient. */
export function RecapMomentSlide({ detail }: { detail: RecapSlideDetail }) {
  const { slide, moment, artist, stage } = detail;
  return (
    <View style={styles.root}>
      <Image source={{ uri: moment.photo_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />
      <LinearGradient colors={['transparent', 'rgba(11,6,32,0.55)', colors.bg]} locations={[0.35, 0.65, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.bottom}>
        <View style={styles.meta}>
          <Text style={[typography.overline, { color: colors.primary }]}>{format(new Date(moment.taken_at), 'HH:mm')}</Text>
          {stage ? <StageTag name={stage.name} size="sm" /> : null}
        </View>
        {artist ? <Text style={[typography.display, { color: colors.text }]}>{artist.name.toUpperCase()}</Text> : null}
        <Text style={[typography.title, { color: colors.text }]}>{slide.ai_caption}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, justifyContent: 'flex-end' },
  bottom: { padding: spacing.xl, paddingBottom: spacing.xxl * 2, gap: spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
