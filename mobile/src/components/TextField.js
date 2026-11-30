// TextField: a label above an input box.
// Accepts every normal TextInput prop (value, onChangeText, secureTextEntry, ...).
//   <TextField label="Email" value={email} onChangeText={setEmail} />
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { fonts, font, makeStyles, radius, sizes, useAppTheme } from '../theme';

export default function TextField({ label, style, ...inputProps }) {
  const t = useAppTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrap, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={t.placeholder}
        selectionColor={t.primary}
        accessibilityLabel={label}
        {...inputProps}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, focused && styles.inputFocused]}
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: 6 },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  input: {
    height: sizes.input,
    borderWidth: 1,
    borderColor: t.inputBorder,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontSize: font.body,
    fontFamily: fonts.regular,
    color: t.text,
    backgroundColor: t.surface,
  },
  inputFocused: { borderColor: t.primary, borderWidth: 1.5 },
}));
