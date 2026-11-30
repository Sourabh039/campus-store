// EDIT LISTING  ->  route "/product/123/edit"
// FR-3.2 the seller changes their listing. Uses the same form as Sell (ListingForm),
// filled in with the listing's current values. Sends PUT /api/products/:id.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ListingForm from '../../../components/ListingForm';
import ScreenHeader from '../../../components/ScreenHeader';
import { LinkUpLoader } from '../../../components/loaders';
import api, { getErrorMessage } from '../../../services/api';
import { updateListing } from '../../../services/listings';
import { imageUrl } from '../../../utils/format';
import { fonts, font, makeStyles, spacing, useAppTheme } from '../../../theme';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const [initial, setInitial] = useState(null); // the form's starting values
  const [error, setError] = useState('');

  // Load the listing and turn it into form values.
  useEffect(() => {
    api
      .get(`/products/${id}`)
      .then((res) => {
        const p = res.data.product;
        if (!p.is_mine) {
          setError('You can only edit your own listings.');
          return;
        }
        setInitial({
          // Saved photos keep their image_id, so the server knows to keep them.
          photos: p.images.map((img) => ({ uri: imageUrl(img.image_url), image_id: img.image_id })),
          title: p.title,
          price: String(Math.round(p.price)),
          negotiable: p.is_negotiable,
          categoryId: p.category_id,
          condition: p.item_condition,
          description: p.description || '',
        });
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  async function handleSave(form) {
    await updateListing(id, form); // an error here is shown by ListingForm
    router.back(); // the detail screen reloads itself when it comes back into view
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Edit listing" onClose={() => router.back()} closeLabel="Cancel editing" />

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : !initial ? (
        <View style={styles.loading}>
          <LinkUpLoader size={96} onDark={t.mode === 'dark'} />
        </View>
      ) : (
        <ListingForm initial={initial} submitLabel="Save changes" onSubmit={handleSave} />
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { margin: spacing.xxl, fontSize: font.body, fontFamily: fonts.regular, color: t.danger, textAlign: 'center' },
}));
