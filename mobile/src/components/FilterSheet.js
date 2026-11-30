// FilterSheet: the panel that slides up when you tap the filter button on Home.
// Lets the user pick a condition and a price range (FR-4.3).
//   <FilterSheet visible={...} filters={...} onApply={(f) => ...} onClose={...} />
// filters = { condition: 'Good' | null, minPrice: '100' | '', maxPrice: '' }
import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Chip from './Chip';
import TextField from './TextField';
import Button from './Button';
import { fonts, font, makeStyles, radius, spacing } from '../theme';

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];
export const EMPTY_FILTERS = { condition: null, minPrice: '', maxPrice: '' };

export default function FilterSheet({ visible, filters, onApply, onClose }) {
  const styles = useStyles();
  // A working copy: changes only count when the user taps "Show results".
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState('');

  // Every time the sheet opens, start from the filters currently in use.
  useEffect(() => {
    if (visible) {
      setDraft(filters);
      setError('');
    }
  }, [visible, filters]);

  function update(field, value) {
    setDraft((old) => ({ ...old, [field]: value }));
  }

  function handleApply() {
    const min = draft.minPrice === '' ? null : Number(draft.minPrice);
    const max = draft.maxPrice === '' ? null : Number(draft.maxPrice);
    if (min !== null && max !== null && min > max) {
      setError('Min price cannot be more than max price.');
      return;
    }
    onApply(draft);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Tapping the dark area closes the sheet */}
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close filters" />

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.heading}>Filters</Text>

        <Text style={styles.label}>Condition</Text>
        <View style={styles.chipRow}>
          <Chip label="Any" selected={!draft.condition} onPress={() => update('condition', null)} />
          {CONDITIONS.map((c) => (
            <Chip key={c} label={c} selected={draft.condition === c} onPress={() => update('condition', c)} />
          ))}
        </View>

        <Text style={styles.label}>Price (₹)</Text>
        <View style={styles.priceRow}>
          <TextField
            label="Min"
            placeholder="0"
            value={draft.minPrice}
            onChangeText={(v) => update('minPrice', v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={7}
            style={styles.flex}
          />
          <TextField
            label="Max"
            placeholder="Any"
            value={draft.maxPrice}
            onChangeText={(v) => update('maxPrice', v.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={7}
            style={styles.flex}
          />
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.buttons}>
          <View style={styles.flex}>
            <Button title="Clear" variant="secondary" onPress={() => onApply(EMPTY_FILTERS)} />
          </View>
          <View style={styles.flex}>
            <Button title="Show results" onPress={handleApply} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  backdrop: { flex: 1, backgroundColor: t.overlay },
  sheet: {
    backgroundColor: t.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.xxl,
    paddingTop: spacing.md,
    paddingBottom: 36,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.border, marginBottom: spacing.sm },
  heading: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text, marginBottom: spacing.xs },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  priceRow: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  error: { fontSize: font.small, fontFamily: fonts.regular, color: t.danger },
  buttons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
}));
