import type { PersonContact } from '@redirect/shared';
import { Linking, StyleSheet, Text } from 'react-native';

import { Card } from '@/components/Card';
import { ListItem } from '@/components/ListItem';
import { colors, typography } from '@/theme';

type Props = { lead: PersonContact | null; isMe: boolean };

export function LeadContactCard({ lead, isMe }: Props) {
  if (isMe) return null;
  if (!lead) {
    return (
      <Card>
        <Text style={[typography.body, styles.muted]}>Your team has no lead assigned yet.</Text>
      </Card>
    );
  }

  const phone = lead.phone;
  return (
    <Card style={styles.card}>
      <ListItem
        title={lead.display_name}
        subtitle={phone ? `Team lead · tap to call ${phone}` : 'Team lead · no phone number'}
        left={<Text style={styles.icon}>🧑‍✈️</Text>}
        right={phone ? <Text style={styles.icon}>📞</Text> : undefined}
        onPress={phone ? () => void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`) : undefined}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 0 },
  icon: { fontSize: 24 },
  muted: { color: colors.textMuted },
});
