// SELL AN ITEM  ->  route "/post"  (tab 2)
// FR-3.1 create a listing with 1-5 photos, FR-3.4 negotiable.
// Mockup: docs/ui-design/PostListing.dc.html
// The form itself is components/ListingForm.js (shared with Edit listing).
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import ListingForm from '../../components/ListingForm';
import ScreenHeader from '../../components/ScreenHeader';
import { createListing } from '../../services/listings';
import { useAppTheme } from '../../theme';

export default function PostScreen() {
  const router = useRouter();
  const t = useAppTheme();
  // Changing the key gives a brand-new, empty form after posting.
  const [formKey, setFormKey] = useState(0);

  async function handlePost(form) {
    await createListing(form); // an error here is shown by ListingForm
    setFormKey((k) => k + 1);
    // Open Home and tell it to reload, so the new listing shows at the top.
    router.navigate({ pathname: '/home', params: { refresh: String(Date.now()) } });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.background }} edges={['top']}>
      <ScreenHeader title="Sell an item" onClose={() => router.navigate('/home')} />
      <ListingForm
        key={formKey}
        submitLabel="Post listing"
        loadingText="Posting…"
        hint="Your listing appears on the Home feed right away."
        onSubmit={handlePost}
      />
    </SafeAreaView>
  );
}
