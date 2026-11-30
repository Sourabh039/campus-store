// A simple "this screen is coming soon" page, used while we build each real screen.
// It shows a title, which requirement the screen is for, and buttons to move around.
//
// Usage:
//   <PlaceholderScreen
//     title="Chats"
//     note="M6 · your conversations"
//     buttons={[{ label: 'Open a sample chat', onPress: () => router.push('/chat/1') }]}
//   />
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from './Button';
import { fonts, font, makeStyles, radius, spacing } from '../theme';

export default function PlaceholderScreen({ title, note, buttons = [], safeTop = true }) {
  const styles = useStyles();

  return (
    <SafeAreaView style={styles.screen} edges={safeTop ? ['top'] : []}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        {!!note && <Text style={styles.note}>{note}</Text>}
        <Text style={styles.soon}>Placeholder: the real screen is built in a later step.</Text>

        {buttons.map((b, i) => (
          <Button key={b.label} title={b.label} onPress={b.onPress} variant={i === 0 ? 'primary' : 'secondary'} />
        ))}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.background,
    padding: spacing.xxl,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: t.surface,
    borderColor: t.border,
    borderWidth: 1,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: { fontSize: font.title, fontFamily: fonts.bold, color: t.text },
  note: { fontSize: font.small, fontFamily: fonts.medium, color: t.accentText },
  soon: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted, marginBottom: spacing.sm },
}));
