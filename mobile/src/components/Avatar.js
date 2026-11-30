// Avatar: a person's photo, or their initials on a brand-coloured circle.
//   <Avatar name="Riya Sharma" />            -> "RS"
//   <Avatar name="Riya" imagePath="/uploads/..." size={56} />
import { Image, Text, View } from 'react-native';
import { imageUrl } from '../utils/format';
import { fonts, makeStyles } from '../theme';

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ? parts[0][0] : '?';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export default function Avatar({ name, imagePath, size = 44 }) {
  const styles = useStyles();
  const circle = { width: size, height: size, borderRadius: size / 2 };

  if (imagePath) {
    return <Image source={{ uri: imageUrl(imagePath) }} style={circle} accessibilityLabel={name} />;
  }
  return (
    <View style={[styles.circle, circle]} accessibilityLabel={name}>
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{initials(name)}</Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  // Brand-green circle with white letters (lime circle, dark letters in dark mode).
  circle: { backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' },
  text: { color: t.onPrimary, fontFamily: fonts.bold },
}));
