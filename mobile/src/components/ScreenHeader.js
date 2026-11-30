// ScreenHeader: white top bar with an X (close) button and a title.
// Used by "Sell an item", "Edit listing" and "Notifications".
//   <ScreenHeader title="Sell an item" onClose={() => router.navigate('/home')} />
//   <ScreenHeader title="Notifications" icon="chevron-left" closeLabel="Back" onClose={router.back} />
import { Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { fonts, font, makeStyles, sizes, spacing, useAppTheme } from '../theme';

export default function ScreenHeader({ title, onClose, closeLabel = 'Close', icon = 'x' }) {
  const t = useAppTheme();
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel={closeLabel}>
        <Feather name={icon} size={icon === 'x' ? 22 : 26} color={t.text} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  header: {
    height: 64,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: t.surface,
    borderBottomWidth: 1,
    borderBottomColor: t.border,
  },
  close: { width: sizes.touch, height: sizes.touch, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
}));
