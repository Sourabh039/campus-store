// PRODUCT DETAIL  ->  route "/product/123"
// FR-4.4 photos, price, description, seller info and a Chat button.
// FR-3.2 / FR-3.3 the seller instead sees Reserve / Mark sold / Edit / Delete.
// Mockup: docs/ui-design/ProductDetail.dc.html   Data: GET /api/products/:id
// The [id] folder name means "any value here"; we read it with useLocalSearchParams.
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Avatar from '../../../components/Avatar';
import HeartButton from '../../../components/HeartButton';
import { ChasingCs, LinkUpLoader } from '../../../components/loaders';
import Button from '../../../components/Button';
import ReportSheet from '../../../components/ReportSheet';
import api, { getErrorMessage } from '../../../services/api';
import { startChat } from '../../../services/chats';
import { formatPrice, imageUrl, timeAgo } from '../../../utils/format';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../../theme';

const PHOTO_HEIGHT = 300;

// Coloured banner for listings that are not Active (colours from the theme t).
function getStatusNote(status, t) {
  const notes = {
    Reserved: { text: 'Reserved: the seller is holding this for a buyer.', bg: t.warningBg, color: t.warningText },
    Sold: { text: 'Sold: this item is no longer available.', bg: t.surfaceAlt, color: t.textMuted },
    Hidden: { text: 'Hidden by an admin: only you can see this listing.', bg: t.dangerBg, color: t.danger },
    Expired: { text: 'Expired: not updated for 60 days. Renew it to show it again.', bg: t.surfaceAlt, color: t.textMuted },
  };
  return notes[status];
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets(); // space taken by the phone's status bar / home bar
  const { width } = useWindowDimensions(); // screen width = width of one photo

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [busy, setBusy] = useState(false); // a status change / delete is running
  const [openingChat, setOpeningChat] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  async function load() {
    setError('');
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.product);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // Load every time this screen is shown, e.g. again after coming back from Edit.
  useFocusEffect(
    useCallback(() => {
      load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id])
  );

  // FR-6.1 "Chat with seller": start the chat (or reopen the one we already have) and open it.
  async function openChat() {
    setOpeningChat(true);
    try {
      const conversationId = await startChat(product.product_id);
      router.push(`/chat/${conversationId}`);
    } catch (err) {
      Alert.alert('Could not open chat', getErrorMessage(err));
    } finally {
      setOpeningChat(false);
    }
  }

  // ---- Seller actions (FR-3.2, FR-3.3) ----

  async function changeStatus(newStatus) {
    setBusy(true);
    try {
      await api.patch(`/products/${product.product_id}/status`, { status: newStatus });
      setProduct((p) => ({ ...p, status: newStatus }));
    } catch (err) {
      Alert.alert('Could not update', getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function confirmSold() {
    Alert.alert('Mark as sold?', 'Buyers will no longer see it on Home. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark sold', onPress: () => changeStatus('Sold') },
    ]);
  }

  function confirmDelete() {
    Alert.alert('Delete listing?', 'The listing and its photos are removed for good.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await api.delete(`/products/${product.product_id}`);
            router.navigate({ pathname: '/home', params: { refresh: String(Date.now()) } });
          } catch (err) {
            setBusy(false);
            Alert.alert('Could not delete', getErrorMessage(err));
          }
        },
      },
    ]);
  }

  // The ⋮ button: Edit (not for Sold listings) and Delete.
  function openMoreMenu() {
    const options = [];
    if (product.status !== 'Sold') {
      options.push({ text: 'Edit listing', onPress: () => router.push(`/product/${product.product_id}/edit`) });
    }
    options.push({ text: 'Delete listing', style: 'destructive', onPress: confirmDelete });
    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Your listing', null, options);
  }

  // Round back button, drawn on top of the photo.
  const backButton = (
    <Pressable
      onPress={() => router.back()}
      style={[styles.roundButton, { top: insets.top + 12, left: 16 }]}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Feather name="chevron-left" size={22} color={t.text} />
    </Pressable>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        {/* The two Cs of the logo linking up (white + lime version in dark mode) */}
        <LinkUpLoader size={96} onDark={t.mode === 'dark'} />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={[styles.center, { paddingHorizontal: spacing.xxl }]}>
        {backButton}
        <Feather name="alert-circle" size={32} color={t.textMuted} />
        <Text style={styles.errorText}>{error || 'This listing is not available'}</Text>
        <Button title="Try again" variant="secondary" onPress={load} />
      </View>
    );
  }

  const statusNote = getStatusNote(product.status, t);
  const seller = product.seller;
  const sellerLine = [seller.department, seller.year ? `Year ${seller.year}` : null, seller.hostel]
    .filter(Boolean)
    .join(' · ');

  // What the seller sees at the bottom, depending on the status.
  function renderSellerBar() {
    if (product.status === 'Hidden') {
      return <Text style={styles.mineText}>An admin hid this listing. You will be notified after the review.</Text>;
    }
    if (busy) {
      return (
        <View style={styles.busy}>
          <ChasingCs size={28} />
        </View>
      );
    }
    return (
      <>
        <Pressable
          style={styles.squareButton}
          onPress={openMoreMenu}
          accessibilityRole="button"
          accessibilityLabel="More options: edit or delete"
        >
          <Feather name="more-vertical" size={20} color={t.textMuted} />
        </Pressable>

        {product.status === 'Active' && (
          <>
            <View style={styles.flex}>
              <Button title="Reserve" variant="secondary" onPress={() => changeStatus('Reserved')} />
            </View>
            <View style={styles.flex}>
              <Button title="Mark sold" onPress={confirmSold} />
            </View>
          </>
        )}
        {product.status === 'Reserved' && (
          <>
            <View style={styles.flex}>
              <Button title="Make active" variant="secondary" onPress={() => changeStatus('Active')} />
            </View>
            <View style={styles.flex}>
              <Button title="Mark sold" onPress={confirmSold} />
            </View>
          </>
        )}
        {product.status === 'Expired' && (
          <View style={styles.flex}>
            <Button title="Renew listing" onPress={() => changeStatus('Active')} />
          </View>
        )}
        {product.status === 'Sold' && <Text style={styles.mineText}>You sold this item.</Text>}
      </>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Photo carousel: swipe left/right, one photo per screen width */}
        <View style={styles.photoArea}>
          <FlatList
            data={product.images}
            keyExtractor={(img) => String(img.image_id)}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <Image source={{ uri: imageUrl(item.image_url) }} style={{ width, height: PHOTO_HEIGHT }} resizeMode="cover" />
            )}
          />
          {product.images.length > 1 && (
            <View style={styles.dots}>
              {product.images.map((img, i) => (
                <View key={img.image_id} style={[styles.dot, i === photoIndex && styles.dotActive]} />
              ))}
            </View>
          )}
          {backButton}
          {/* ♥ save to wishlist, top-right on the photo (not on your own listing) */}
          {!product.is_mine && (
            <HeartButton productId={product.product_id} size={44} style={[styles.heart, { top: insets.top + 12 }]} />
          )}
        </View>

        <View style={styles.body}>
          {statusNote && (
            <View style={[styles.statusNote, { backgroundColor: statusNote.bg }]}>
              <Text style={[styles.statusText, { color: statusNote.color }]}>{statusNote.text}</Text>
            </View>
          )}

          {/* Price, title, tags */}
          <View style={styles.titleBlock}>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(product.price)}</Text>
              {product.is_negotiable && <Text style={styles.negotiable}>Negotiable</Text>}
            </View>
            <Text style={styles.title}>{product.title}</Text>
            <View style={styles.tags}>
              <Text style={styles.tag}>{product.item_condition}</Text>
              <Text style={styles.tag}>{product.category}</Text>
              <Text style={styles.posted}>Posted {timeAgo(product.created_at)}</Text>
            </View>
          </View>

          {!!product.description && <Text style={styles.description}>{product.description}</Text>}

          {/* Seller card: public info only (no email / phone). Tap: their public profile (FR-2.3) */}
          <Pressable
            style={({ pressed }) => [styles.sellerCard, pressed && { backgroundColor: t.surfaceAlt }]}
            onPress={() => router.push(`/user/${seller.user_id}`)}
            accessibilityRole="button"
            accessibilityLabel={`View ${seller.name}'s profile`}
          >
            <Avatar name={seller.name} imagePath={seller.profile_image} />
            <View style={styles.flex}>
              <Text style={styles.sellerName}>{product.is_mine ? `${seller.name} (you)` : seller.name}</Text>
              {!!sellerLine && <Text style={styles.sellerMeta}>{sellerLine}</Text>}
            </View>
            <Text style={styles.sellerCount}>
              {seller.active_listings} {seller.active_listings === 1 ? 'listing' : 'listings'}
            </Text>
            <Feather name="chevron-right" size={18} color={t.textMuted} />
          </Pressable>

          <View style={styles.safety}>
            <Feather name="shield" size={20} color={t.primary700} />
            <Text style={styles.safetyText}>
              Meet in a public spot on campus and pay only after you check the item.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom bar: buyers see Report + Chat; the seller sees their own actions */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        {product.is_mine ? (
          renderSellerBar()
        ) : (
          <>
            <Pressable
              style={styles.squareButton}
              onPress={() => setReportOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Report listing"
            >
              <Feather name="flag" size={20} color={t.textMuted} />
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.chatButton,
                pressed && { backgroundColor: t.primaryPressed },
                product.status === 'Sold' && styles.chatDisabled,
              ]}
              disabled={product.status === 'Sold' || openingChat}
              onPress={openChat}
              accessibilityRole="button"
            >
              {openingChat ? (
                <ChasingCs size={24} color={t.onPrimary} trackColor="transparent" />
              ) : (
                <Feather name="message-square" size={20} color={t.onPrimary} />
              )}
              <Text style={styles.chatText}>
                {product.status === 'Sold' ? 'Sold' : openingChat ? 'Opening chat…' : 'Chat with seller'}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      {/* FR-7.1 Report this listing */}
      <ReportSheet
        visible={reportOpen}
        title="Report listing"
        target={{ product_id: product.product_id }}
        onClose={() => setReportOpen(false)}
        // Enough reports and the listing is hidden: it's gone for buyers, so leave the page.
        onDone={(result) => result.hidden && router.back()}
      />
    </View>
  );
}

// Layout from ProductDetail.dc.html, colours / font from the brand kit
const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: t.background },
  errorText: { fontSize: font.body, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
  photoArea: { height: PHOTO_HEIGHT, backgroundColor: t.accentTint },
  roundButton: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: { position: 'absolute', right: 16 },
  busy: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.7)' },
  dotActive: { width: 18, backgroundColor: t.text },
  body: { padding: spacing.xl, gap: spacing.lg },
  statusNote: { borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  statusText: { fontSize: font.small, fontFamily: fonts.medium },
  titleBlock: { gap: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  price: { fontSize: 30, fontFamily: fonts.bold, color: t.price, letterSpacing: -0.5 },
  // Lime pill with dark-green text (brand rule: text on lime is dark green)
  negotiable: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: t.onAccent,
    backgroundColor: t.accent,
    borderRadius: radius.pill,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  title: { fontSize: 21, lineHeight: 27, fontFamily: fonts.bold, color: t.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  tag: {
    fontSize: 12,
    fontFamily: fonts.medium,
    color: t.text,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  posted: { fontSize: 12, fontFamily: fonts.medium, color: t.textMuted },
  description: { fontSize: 15, lineHeight: 23, fontFamily: fonts.regular, color: t.text },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: 14,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xl,
  },
  sellerName: { fontSize: font.body, fontFamily: fonts.bold, color: t.text },
  sellerMeta: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted, marginTop: 2 },
  sellerCount: { fontSize: 12, fontFamily: fonts.medium, color: t.textMuted },
  safety: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: t.accentTint,
    borderRadius: radius.lg,
  },
  safetyText: { flex: 1, fontSize: font.small, lineHeight: 19, fontFamily: fonts.regular, color: t.primary700 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52 + 14,
    paddingHorizontal: spacing.xl,
    paddingTop: 14,
    backgroundColor: t.surface,
    borderTopWidth: 1,
    borderTopColor: t.border,
  },
  squareButton: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatButton: {
    flex: 1,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: t.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  chatDisabled: { backgroundColor: t.soldBadge },
  chatText: { fontSize: 16, fontFamily: fonts.bold, color: t.onPrimary },
  mineText: {
    flex: 1,
    fontSize: font.small,
    lineHeight: 19,
    fontFamily: fonts.regular,
    color: t.textMuted,
    textAlign: 'center',
    paddingVertical: 8,
  },
}));
