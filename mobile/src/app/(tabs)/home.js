// HOME FEED  ->  route "/home"  (tab 1)
// FR-4.1 latest Active listings with infinite scroll, FR-4.2 search, FR-4.3 filters + sort.
// Mockup: docs/ui-design/Home.dc.html
// Data: GET /api/categories (chips) and GET /api/products (the grid).
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Chip from '../../components/Chip';
import Button from '../../components/Button';
import ProductCard from '../../components/ProductCard';
import FilterSheet, { EMPTY_FILTERS } from '../../components/FilterSheet';
import { ChasingCs, ProductGridSkeleton } from '../../components/loaders';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { fonts, font, logos, makeStyles, radius, spacing, useAppTheme } from '../../theme';

// Tapping the sort label moves to the next one in this list.
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];
const PAGE_SIZE = 20;
const SPACER = { product_id: 'spacer' };

export default function HomeScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { user } = useAuth();
  // Sell an item opens Home with ?refresh=<time> after posting.
  const { refresh } = useLocalSearchParams();
  const listRef = useRef(null);
  const [reloadKey, setReloadKey] = useState(0);

  // What the user has chosen
  const [searchText, setSearchText] = useState(''); // what is typed right now
  const [search, setSearch] = useState(''); // what we actually search for (after a short pause)
  const [categoryId, setCategoryId] = useState(null); // null = "All"
  const [sortIndex, setSortIndex] = useState(0);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);

  // What came from the server
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Loading states
  const [loading, setLoading] = useState(true); // first load / new search
  const [refreshing, setRefreshing] = useState(false); // pull down
  const [loadingMore, setLoadingMore] = useState(false); // scrolled to the bottom
  const [error, setError] = useState('');

  // Each request gets a number. If an older request answers late
  // (user typed more in the meantime), we ignore its answer.
  const requestId = useRef(0);

  const filtersActive = !!(filters.condition || filters.minPrice || filters.maxPrice);

  // Load the category chips once.
  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories))
      .catch(() => {}); // the feed still works without chips
  }, []);

  // Wait until the user stops typing for 0.4 s before searching.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Get one page of products from the server.
  // replace = true -> start a fresh list (page 1); false -> add to the end.
  async function loadProducts(pageToLoad, replace) {
    const myId = ++requestId.current;
    const params = { page: pageToLoad, limit: PAGE_SIZE, sort: SORTS[sortIndex].value };
    if (search) params.search = search;
    if (categoryId) params.category = categoryId;
    if (filters.condition) params.condition = filters.condition;
    if (filters.minPrice) params.min_price = filters.minPrice;
    if (filters.maxPrice) params.max_price = filters.maxPrice;

    try {
      const res = await api.get('/products', { params });
      if (myId !== requestId.current) return; // an old answer: ignore it
      setProducts((old) => (replace ? res.data.products : [...old, ...res.data.products]));
      setPage(pageToLoad);
      setHasMore(res.data.hasMore);
      setError('');
    } catch (err) {
      if (myId !== requestId.current) return;
      setError(getErrorMessage(err));
    } finally {
      if (myId === requestId.current) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    }
  }

  // Whenever search, category, sort or filters change (or a reload is asked for):
  // start again from page 1.
  useEffect(() => {
    setLoading(true);
    loadProducts(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryId, sortIndex, filters, reloadKey]);

  // Just posted a listing? Clear search + filters so it is visible, reload, scroll to top.
  useEffect(() => {
    if (!refresh) return;
    setSearchText('');
    setSearch('');
    setCategoryId(null);
    setSortIndex(0);
    setFilters(EMPTY_FILTERS);
    setReloadKey((k) => k + 1);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [refresh]);

  function handleRefresh() {
    setRefreshing(true);
    loadProducts(1, true);
  }

  function handleEndReached() {
    // Only load more if there is more, and we're not already loading.
    if (!hasMore || loading || loadingMore || refreshing) return;
    setLoadingMore(true);
    loadProducts(page + 1, false);
  }

  // ---- Pieces of the screen ----

  const sectionTitle = search ? `Results for "${search}"` : 'Fresh listings';

  const listHeader = (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle} numberOfLines={1}>
        {sectionTitle}
      </Text>
      <Pressable
        onPress={() => setSortIndex((i) => (i + 1) % SORTS.length)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Sort: ${SORTS[sortIndex].label}. Tap to change`}
        style={styles.sortButton}
      >
        <Feather name="chevrons-down" size={14} color={t.textMuted} />
        <Text style={styles.sortText}>{SORTS[sortIndex].label}</Text>
      </Pressable>
    </View>
  );

  function renderEmpty() {
    if (loading) {
      // Shimmering cards shaped like the real ones while the first page loads
      return <ProductGridSkeleton count={6} />;
    }
    if (error) {
      return (
        <View style={styles.message}>
          <Feather name="wifi-off" size={32} color={t.textMuted} />
          <Text style={styles.messageText}>{error}</Text>
          <Button title="Try again" variant="secondary" onPress={handleRefresh} />
        </View>
      );
    }
    const filtered = search || categoryId || filtersActive;
    return (
      <View style={styles.message}>
        <Feather name="package" size={32} color={t.textMuted} />
        <Text style={styles.messageTitle}>{filtered ? 'Nothing matches' : 'No listings yet'}</Text>
        <Text style={styles.messageText}>
          {filtered
            ? 'Try another word, category or filter.'
            : 'Be the first to sell something on your campus.'}
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top part stays still while the grid scrolls */}
      <View style={styles.top}>
        <View style={styles.header}>
          {/* Brand logo (mark + "campusstore") with the tagline under it */}
          <View style={styles.brandBlock}>
            <Image source={logos.full[t.mode]} style={styles.logo} resizeMode="contain" accessibilityLabel="Campus Store" />
            <Text style={styles.kicker}>Your campus marketplace</Text>
          </View>
          <Pressable
            style={styles.iconCircle}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={() => Alert.alert('Coming soon', 'Notifications are added in a later step.')}
          >
            <Feather name="bell" size={20} color={t.text} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={18} color={t.textMuted} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search books, cycles, gadgets"
              placeholderTextColor={t.placeholder}
              selectionColor={t.primary}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search listings"
              onSubmitEditing={() => setSearch(searchText.trim())}
            />
            {!!searchText && (
              <Pressable onPress={() => setSearchText('')} hitSlop={10} accessibilityLabel="Clear search">
                <Feather name="x" size={18} color={t.textMuted} />
              </Pressable>
            )}
          </View>
          <Pressable
            style={styles.filterButton}
            onPress={() => setFilterOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Filters"
          >
            <Feather name="sliders" size={20} color={t.onPrimary} />
            {filtersActive && <View style={styles.filterDot} />}
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All" selected={categoryId === null} onPress={() => setCategoryId(null)} />
          {categories.map((c) => (
            <Chip
              key={c.category_id}
              label={c.name}
              selected={categoryId === c.category_id}
              onPress={() => setCategoryId(c.category_id)}
            />
          ))}
        </ScrollView>
      </View>

      {/* The grid: FlatList only draws the cards that are on screen, so it stays fast */}
      <FlatList
        ref={listRef}
        // Odd number of cards? Add an invisible spacer so the last card stays half width.
        data={products.length % 2 === 1 ? [...products, SPACER] : products}
        keyExtractor={(item) => String(item.product_id)}
        numColumns={2}
        renderItem={({ item }) =>
          item === SPACER ? (
            <View style={styles.spacer} />
          ) : (
            <ProductCard
              product={item}
              onPress={() => router.push(`/product/${item.product_id}`)}
              // No ♥ on your own listings (you can't save them)
              showHeart={!user || item.seller_id !== user.user_id}
            />
          )
        }
        ListFooterComponent={
          loadingMore ? <ChasingCs size={28} style={styles.footer} /> : null
        }
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmpty}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[t.primary, t.accent]} tintColor={t.primary} />
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />

      <FilterSheet
        visible={filterOpen}
        filters={filters}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => {
          setFilters(f);
          setFilterOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

// Layout from Home.dc.html, colours / font from the brand kit
const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.background },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandBlock: { gap: 4 },
  // The logo picture is 1600 x 233, so 190 wide -> about 28 high.
  logo: { width: 190, height: 28 },
  kicker: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: t.border,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: { flexDirection: 'row', gap: 10 },
  searchBox: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.lg,
    backgroundColor: t.surface,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: fonts.regular, color: t.text, paddingVertical: 0 },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: t.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: t.accent, // lime dot = "a filter is on"
    borderWidth: 1.5,
    borderColor: t.primary,
  },
  chips: { gap: spacing.sm, paddingBottom: spacing.xs },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md, flexGrow: 1 },
  row: { gap: spacing.md },
  spacer: { flex: 1 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: { flex: 1, fontSize: 20, fontFamily: fonts.bold, color: t.text },
  sortButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: spacing.sm },
  sortText: { fontSize: font.small, fontFamily: fonts.medium, color: t.textMuted },
  centerSpace: { marginTop: 60 },
  message: { alignItems: 'center', gap: spacing.md, paddingTop: 60, paddingHorizontal: spacing.xl },
  messageTitle: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  messageText: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
  footer: { alignSelf: 'center', marginVertical: spacing.lg },
}));
