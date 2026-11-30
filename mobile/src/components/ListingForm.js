// ListingForm: the listing form used by BOTH "Sell an item" and "Edit listing".
// Photos, title, price + negotiable, category, condition, description, and a submit button.
//
//   <ListingForm
//     initial={...}                 starting values (empty for Sell, the listing for Edit)
//     submitLabel="Post listing"
//     hint="Your listing appears on the Home feed right away."
//     onSubmit={async (form) => {...}}   do the upload; throw to show an error
//     loadingText="Posting…"        shown in the button while saving
//   />
// While saving, the brand "draw-on" logo covers the screen ("Uploading photos…").
//
// form = { photos, title, price, negotiable, categoryId, condition, description }
// photos = [{ uri, name, type }] for new photos, or [{ uri, image_id }] for ones already saved.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import PhotoPicker from './PhotoPicker';
import TextField from './TextField';
import Chip from './Chip';
import Button from './Button';
import { DrawOnLoader } from './loaders';
import api, { getErrorMessage } from '../services/api';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../theme';

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

export const EMPTY_LISTING = {
  photos: [],
  title: '',
  price: '',
  negotiable: false,
  categoryId: null,
  condition: null,
  description: '',
};

export default function ListingForm({ initial = EMPTY_LISTING, submitLabel, hint, onSubmit, loadingText = 'Saving…' }) {
  const t = useAppTheme();
  const styles = useStyles();
  const [form, setForm] = useState(initial);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Change one field of the form, keep the rest.
  function update(field, value) {
    setForm((old) => ({ ...old, [field]: value }));
  }

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  // Same rules as the server, checked here first so the user gets the message right away.
  function checkForm() {
    if (form.photos.length === 0) return 'Please add at least 1 photo.';
    if (!form.title.trim()) return 'Please enter a title.';
    if (form.price === '') return 'Please enter a price (0 if it is free).';
    if (!form.categoryId) return 'Please choose a category.';
    if (!form.condition) return 'Please choose the condition.';
    return '';
  }

  async function handleSubmit() {
    const problem = checkForm();
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <PhotoPicker photos={form.photos} onChange={(p) => update('photos', p)} max={5} />

        <TextField
          label="Title"
          placeholder="e.g. Scientific calculator"
          value={form.title}
          onChangeText={(v) => update('title', v)}
          maxLength={120}
        />

        {/* Price with ₹ in front, and the Negotiable tick box next to it */}
        <View style={styles.priceRow}>
          <View style={styles.flex}>
            <Text style={styles.label}>Price</Text>
            <View style={styles.priceBox}>
              <Text style={styles.rupee}>₹</Text>
              <TextInput
                value={form.price}
                onChangeText={(v) => update('price', v.replace(/[^0-9]/g, ''))}
                placeholder="0"
                placeholderTextColor={t.placeholder}
                selectionColor={t.primary}
                keyboardType="number-pad"
                maxLength={7}
                style={styles.priceInput}
                accessibilityLabel="Price in rupees"
              />
            </View>
          </View>
          <Pressable
            onPress={() => update('negotiable', !form.negotiable)}
            style={styles.checkRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: form.negotiable }}
          >
            <View style={[styles.checkbox, form.negotiable && styles.checkboxOn]}>
              {form.negotiable && <Feather name="check" size={15} color={t.onPrimary} />}
            </View>
            <Text style={styles.checkText}>Negotiable</Text>
          </Pressable>
        </View>

        <View>
          <Text style={styles.label}>Category</Text>
          <View style={styles.chipRow}>
            {categories.map((c) => (
              <Chip
                key={c.category_id}
                label={c.name}
                selected={form.categoryId === c.category_id}
                onPress={() => update('categoryId', c.category_id)}
              />
            ))}
          </View>
        </View>

        <View>
          <Text style={styles.label}>Condition</Text>
          <View style={styles.conditionRow}>
            {CONDITIONS.map((c) => {
              const selected = form.condition === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => update('condition', c)}
                  style={[styles.conditionBox, selected && styles.conditionBoxOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.conditionText, selected && styles.conditionTextOn]}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <Text style={styles.label}>Description</Text>
          <TextInput
            value={form.description}
            onChangeText={(v) => update('description', v)}
            placeholder="How old is it, any marks or missing parts?"
            placeholderTextColor={t.placeholder}
            selectionColor={t.primary}
            multiline
            maxLength={2000}
            textAlignVertical="top"
            style={styles.textArea}
            accessibilityLabel="Description"
          />
        </View>
      </ScrollView>

      {/* Bottom bar with the submit button (stays visible while scrolling) */}
      <View style={styles.bottomBar}>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button title={submitLabel} onPress={handleSubmit} loading={saving} loader="spinner" loadingText={loadingText} />
        {!!hint && <Text style={styles.hint}>{hint}</Text>}
      </View>

      {/* While uploading: the logo draws itself over a soft cover, and nothing can be tapped */}
      <Modal visible={saving} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.uploadCover} accessibilityViewIsModal>
          {t.mode === 'dark' ? (
            <DrawOnLoader color="#FFFFFF" accentColor={t.accent} ghostColor="rgba(255,255,255,0.15)" />
          ) : (
            <DrawOnLoader />
          )}
          <Text style={styles.uploadText}>
            {form.photos.some((p) => !p.image_id) ? 'Uploading photos…' : 'Saving changes…'}
          </Text>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  form: { paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, gap: 14 },
  label: { fontSize: font.small, fontFamily: fonts.medium, color: t.text, marginBottom: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  priceBox: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: t.inputBorder,
    borderRadius: radius.md,
    backgroundColor: t.surface,
  },
  rupee: { fontSize: font.body, fontFamily: fonts.bold, color: t.textMuted },
  priceInput: { flex: 1, fontSize: 15, fontFamily: fonts.regular, color: t.text, paddingVertical: 0 },
  checkRow: { height: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: t.inputBorder,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: t.primary, borderColor: t.primary },
  checkText: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  conditionRow: { flexDirection: 'row', gap: spacing.sm },
  conditionBox: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.inputBorder,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionBoxOn: { borderWidth: 1.5, borderColor: t.primary, backgroundColor: t.accentTint },
  conditionText: { fontSize: 12, fontFamily: fonts.medium, color: t.text },
  conditionTextOn: { fontFamily: fonts.bold, color: t.link },
  textArea: {
    height: 88,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: t.inputBorder,
    borderRadius: radius.md,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: t.text,
    backgroundColor: t.surface,
  },
  bottomBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
    backgroundColor: t.surface,
    borderTopWidth: 1,
    borderTopColor: t.border,
  },
  error: { fontSize: font.small, fontFamily: fonts.regular, lineHeight: 19, color: t.danger, textAlign: 'center' },
  hint: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
  uploadCover: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // background colour at 94% (from the loader kit's README)
    backgroundColor: t.mode === 'dark' ? 'rgba(8, 20, 15, 0.94)' : 'rgba(247, 245, 238, 0.94)',
  },
  uploadText: { marginTop: 20, fontSize: font.body, fontFamily: fonts.medium, color: t.textMuted },
}));
