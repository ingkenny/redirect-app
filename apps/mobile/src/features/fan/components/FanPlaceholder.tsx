import { StyleSheet, View } from 'react-native';
import { EmptyState } from '../../../components/EmptyState';
import { colors } from '../../../theme';
import { FanHeader } from './FanHeader';

export type FanPlaceholderProps = { title: string; emoji: string; message: string };

/** TEMP screen body until the real fan screen lands. */
export function FanPlaceholder({ title, emoji, message }: FanPlaceholderProps) {
  return (
    <View style={styles.root}>
      <FanHeader title={title} />
      <EmptyState emoji={emoji} title="Coming soon" message={message} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
