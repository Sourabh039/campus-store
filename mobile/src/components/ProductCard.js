// ProductCard: one listing in the Home / Wishlist grid (docs/ui-design/Home.dc.html).
// Photo on top with a white condition tag and a ♥ button, then price, 2-line title,
// and "Category · time ago". Tapping it opens the product.
//   showHeart={false}  hides the ♥ (e.g. on your own listings)
//   If product.status is not Active (Wishlist), a status pill shows on the photo.
import { Image, Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import HeartButton from './HeartButton';
import StatusBadge from './StatusBadge';
import { formatPrice, imageUrl, timeAgo } from '../utils/format';
import { fonts, font, makeStyles, radius, useAppTheme } from '../theme';

// Soft background colours from the mockup, shown behind / instead of a photo.
const LIGHT_TINTS = ['#E3EFE8', '#EEF6D9', '#FEF3C7', '#F1EADF'];

export default function ProductCard({ product, onPress, showHeart = true }) {
  const t = useAppTheme();
  const styles = useStyles();
  const photo = imageUrl(product.cover_image);
  const tint = t.mode === 'dark' ? t.surfaceAlt : LIGHT_TINTS[product.product_id % LIGHT_TINTS.length];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${product.title}, ${formatPrice(product.price)}`}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.photoBox, { backgroundColor: tint }]}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
        ) : (
          <Feather name="image" size={30} color={t.textMuted} />
        )}
        <Text style={styles.condition}>{product.item_condition}</Text>
        {!!product.status && product.status !== 'Active' && (
          <View style={styles.status}>
            <StatusBadge status={product.status} />
          </View>
        )}
        {showHeart && <HeartButton productId={product.product_id} style={styles.heart} />}
      </View>

      <View style={styles.info}>
        <Text style={styles.price}>{formatPrice(product.price)}</Text>
        <Text style={styles.title} numberOfLines={2}>
          {product.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {product.category} · {timeAgo(product.created_at)}
        </Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    flex: 1, // two cards share a row equally
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  photoBox: { height: 128, alignItems: 'center', justifyContent: 'center' },
  photo: { width: '100%', height: '100%' },
  condition: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    fontSize: font.tiny,
    fontFamily: fonts.bold,
    color: t.text,
    backgroundColor: t.surface,
    borderRadius: radius.sm,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  heart: { position: 'absolute', top: 8, right: 8 },
  status: { position: 'absolute', top: 8, left: 8 },
  info: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 4 },
  price: { fontSize: 16, fontFamily: fonts.bold, color: t.price },
  title: { fontSize: font.small, fontFamily: fonts.regular, lineHeight: 18, height: 36, color: t.text },
  meta: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted },
}));
