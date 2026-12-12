import type { Contact } from '@redirect/shared';
import { Text } from 'react-native';

import { ListItem } from '@/components/ListItem';
import { colors, typography } from '@/theme';
import { callPhone } from '../utils/phone';

/** A useful contact; tap to call. */
export function ContactRow({ contact }: { contact: Contact }) {
  return (
    <ListItem
      title={contact.name}
      subtitle={`${contact.role_label} · ${contact.phone}`}
      right={<Text style={[typography.bodyStrong, { color: colors.primary }]}>📞 Call</Text>}
      onPress={() => callPhone(contact.phone)}
    />
  );
}
