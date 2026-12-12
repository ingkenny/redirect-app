import type { InfoPage } from '@redirect/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { colors, spacing, typography } from '@/theme';
import { plainText } from '../utils/phone';

/** Crew info page; tap to expand. */
export function InfoPageCard({ page }: { page: InfoPage }) {
  const [open, setOpen] = useState(false);
  return (
    <Card onPress={() => setOpen((o) => !o)} accessibilityLabel={`${page.title}, ${open ? 'collapse' : 'expand'}`}>
      <View style={styles.header}>
        <Text style={[typography.heading, styles.title]}>{page.title}</Text>
        <Text style={[typography.bodyStrong, styles.chevron]}>{open ? '−' : '+'}</Text>
      </View>
      {open ? <Text style={[typography.body, styles.body]}>{plainText(page.body_md)}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { color: colors.text, flexShrink: 1 },
  chevron: { color: colors.accent, fontSize: 22, lineHeight: 28 },
  body: { color: colors.textMuted, marginTop: spacing.sm },
});
