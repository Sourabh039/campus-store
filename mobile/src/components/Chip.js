// Chip: a round "pill" button. Used for year, categories, filters.
// Selected = brand green fill (lime in dark mode).
//   <Chip label="2" selected={year === 2} onPress={() => setYear(2)} />
import { Pressable, Text } from 'react-native';
import { fonts, makeStyles, radius, spacing } from '../theme';

export default function Chip({ label, selected = false, onPress }) {
  const styles = useStyles();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={4}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  chip: {
    height: 36,
    minWidth: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.border,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: t.primary, borderColor: t.primary },
  text: { fontSize: 14, fontFamily: fonts.medium, color: t.text },
  textSelected: { color: t.onPrimary },
}));
