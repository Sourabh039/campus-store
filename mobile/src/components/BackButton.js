// BackButton: the round "<" button at the top of screens without a header.
// It goes back one screen.
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { makeStyles, sizes, useAppTheme } from '../theme';

export default function BackButton() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();

  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Feather name="chevron-left" size={22} color={t.text} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  button: {
    width: sizes.touch,
    height: sizes.touch,
    borderRadius: sizes.touch / 2,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: t.accentTint },
}));
