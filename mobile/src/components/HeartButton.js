// HeartButton: the round ♥ button that saves a listing to the wishlist (FR-5.1).
//   <HeartButton productId={5} />            32 px, for product cards
//   <HeartButton productId={5} size={44} />  44 px, on the product photo
// Filled red heart = saved. Uses WishlistContext, so all hearts stay in sync.
import { Alert, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useWishlist } from '../context/WishlistContext';
import { getErrorMessage } from '../services/api';
import { makeStyles, useAppTheme } from '../theme';

export default function HeartButton({ productId, size = 32, style }) {
  const t = useAppTheme();
  const styles = useStyles();
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(productId);

  async function handlePress() {
    try {
      await toggle(productId);
    } catch (err) {
      Alert.alert('Could not update your wishlist', getErrorMessage(err));
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={size < 40 ? 6 : 0} // small heart: easier to hit
      style={({ pressed }) => [
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && { transform: [{ scale: 0.9 }] },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      accessibilityState={{ selected: saved }}
    >
      <Ionicons name={saved ? 'heart' : 'heart-outline'} size={size * 0.55} color={saved ? t.danger : t.text} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  circle: { backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
}));
