// WISHLIST  ->  route "/wishlist"  (tab 2)
// FR-5.2 the listings the user saved, with their current status (Reserved / Sold shows on the photo).
// Data: GET /api/wishlist (through WishlistContext). Tapping ♥ removes an item.
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import ProductCard from '../../components/ProductCard';
import Button from '../../components/Button';
import { ProductGridSkeleton } from '../../components/loaders';
import { useWishlist } from '../../context/WishlistContext';
import { getErrorMessage } from '../../services/api';
import { fonts, font, makeStyles, spacing, useAppTheme } from '../../theme';

const SPACER = { product_id: 'spacer' };

export default function WishlistScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { refresh, isSaved } = useWishlist();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    try {
      setProducts(await refresh());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  // Reload every time the tab is opened (something may have been saved elsewhere).
  useFocusEffect(
    useCallback(() => {
      load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  // Un-saving with ♥ takes the item off this list straight away.
  const visible = products.filter((p) => isSaved(p.product_id));

  function renderEmpty() {
    if (loading) return <ProductGridSkeleton count={4} />;
    if (error) {
      return (
        <View style={styles.message}>
          <Feather name="wifi-off" size={32} color={t.textMuted} />
          <Text style={styles.messageText}>{error}</Text>
          <Button title="Try again" variant="secondary" onPress={load} />
        </View>
      );
    }
    return (
      <View style={styles.message}>
        <Feather name="heart" size={32} color={t.textMuted} />
        <Text style={styles.messageTitle}>Nothing saved yet</Text>
        <Text style={styles.messageText}>Tap the ♥ on any listing to save it here for later.</Text>
        <Button title="Browse listings" onPress={() => router.navigate('/home')} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Wishlist</Text>
        {visible.length > 0 && <Text style={styles.count}>{visible.length} saved</Text>}
      </View>

      <FlatList
        // Odd number of cards? Add an invisible spacer so the last card stays half width.
        data={visible.length % 2 === 1 ? [...visible, SPACER] : visible}
        keyExtractor={(item) => String(item.product_id)}
        numColumns={2}
        renderItem={({ item }) =>
          item === SPACER ? (
            <View style={styles.spacer} />
          ) : (
            <ProductCard product={item} onPress={() => router.push(`/product/${item.product_id}`)} />
          )
        }
        ListEmptyComponent={renderEmpty}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            colors={[t.primary, t.accent]}
            tintColor={t.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.background },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  title: { fontSize: font.title, fontFamily: fonts.bold, color: t.text },
  count: { fontSize: font.small, fontFamily: fonts.medium, color: t.textMuted },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md, flexGrow: 1 },
  row: { gap: spacing.md },
  spacer: { flex: 1 },
  loading: { marginTop: 60 },
  message: { alignItems: 'center', gap: spacing.md, paddingTop: 60, paddingHorizontal: spacing.xl },
  messageTitle: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  messageText: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
}));
