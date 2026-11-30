// Button: the two button styles of the brand, with the brand loaders built in.
//   <Button title="Log in" onPress={...} loading={busy} />                 filled (primary), bouncing dots
//   <Button title="Create account" variant="secondary" ... />              outlined
//   <Button title="Post listing" loader="spinner" loadingText="Posting…" loading={posting} />
// While loading it can't be pressed again.
// Light mode: green button, white text.  Dark mode: lime button, dark text (from the theme).
import { Pressable, Text, View } from 'react-native';
// Imported file-by-file (not from './loaders'), because loaders/index.js also imports this Button.
import ChasingCs from './loaders/ChasingCs';
import LoadingDots from './loaders/LoadingDots';
import { fonts, makeStyles, palette, radius, sizes, useAppTheme } from '../theme';

export default function Button({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary'
  loading = false,
  disabled = false,
  loader = 'dots', // 'dots' | 'spinner'
  loadingText, // optional text next to the spinner, e.g. "Posting…"
}) {
  const t = useAppTheme();
  const styles = useStyles();
  const isPrimary = variant === 'primary';
  const blocked = loading || disabled;
  const textStyle = [styles.text, isPrimary ? styles.textPrimary : styles.textSecondary];

  // On a lime button (dark mode) a lime accent would be invisible, so use the dark background colour.
  const accentOnPrimary = t.mode === 'dark' ? t.background : palette.lime500;

  let content;
  if (!loading) {
    content = <Text style={textStyle}>{title}</Text>;
  } else if (loader === 'spinner') {
    content = (
      <View style={styles.row}>
        <ChasingCs
          size={20}
          color={isPrimary ? t.onPrimary : t.link}
          accentColor={isPrimary ? accentOnPrimary : palette.lime500}
          trackColor={isPrimary ? 'rgba(255,255,255,0.2)' : t.border}
        />
        {!!loadingText && <Text style={[textStyle, styles.loadingText]}>{loadingText}</Text>}
      </View>
    );
  } else {
    content = <LoadingDots color={isPrimary ? accentOnPrimary : t.link} />;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={loading ? `${title}, loading` : title}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.secondary,
        pressed && !loading && (isPrimary ? styles.primaryPressed : styles.secondaryPressed),
        disabled && !loading && styles.disabled,
      ]}
    >
      {content}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  base: {
    height: sizes.button,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  primary: { backgroundColor: t.primary },
  primaryPressed: { backgroundColor: t.primaryPressed },
  secondary: { backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.primary },
  secondaryPressed: { backgroundColor: t.accentTint },
  disabled: { opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { fontSize: 16, fontFamily: fonts.bold },
  textPrimary: { color: t.onPrimary },
  textSecondary: { color: t.link },
  loadingText: { marginLeft: 10 },
}));
