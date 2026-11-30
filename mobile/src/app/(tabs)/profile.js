// PROFILE + MY LISTINGS  ->  route "/profile"  (tab 4)
// FR-2.2 the user's listings by status, with quick Mark sold / Reserve / Edit (FR-3.3, FR-3.2).
// Mockup: docs/ui-design/Profile.dc.html
// Data: user from AuthContext, listings from GET /api/users/me/products.
import { useCallback, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';
import { ChasingCs, ListingRowSkeleton } from '../../components/loaders';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { useChat } from '../../context/ChatContext';
import { getErrorMessage } from '../../services/api';
import { getMyListings, setListingStatus } from '../../services/listings';
import { formatPrice, imageUrl, timeAgo } from '../../utils/format';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../theme';

// The three tabs. Expired and Hidden listings are shown under "Active",
// because they still need the seller's attention.
const TABS = [
  { key: 'Active', label: 'Active', statuses: ['Active', 'Expired', 'Hidden'] },
  { key: 'Reserved', label: 'Reserved', statuses: ['Reserved'] },
  { key: 'Sold', label: 'Sold', statuses: ['Sold'] },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count: savedCount } = useWishlist();
  const { unreadNotifications, refreshNotifications } = useChat();
  const t = useAppTheme();
  const styles = useStyles();

  const [tab, setTab] = useState('Active');
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null); // the listing whose button is working
  const [error, setError] = useState('');

  async function load() {
    try {
      const data = await getMyListings();
      setListings(data.products);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  // Reload every time Profile is opened (a listing may have changed on another screen).
  useFocusEffect(
    useCallback(() => {
      load();
      refreshNotifications();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  async function changeStatus(listing, status) {
    setBusyId(listing.product_id);
    try {
      await setListingStatus(listing.product_id, status);
      // Update just this listing on screen; it moves to its new tab.
      setListings((old) => old.map((l) => (l.product_id === listing.product_id ? { ...l, status } : l)));
    } catch (err) {
      Alert.alert('Could not update', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function confirmSold(listing) {
    Alert.alert('Mark as sold?', `"${listing.title}" will no longer show on Home. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark sold', onPress: () => changeStatus(listing, 'Sold') },
    ]);
  }

  function confirmLogout() {
    Alert.alert('Log out?', 'You will need your email and password to log in again.', [
      { text: 'Cancel', style: 'cancel' },
      // logout() clears the token and the user; the tabs guard then opens Login.
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);
  }


  if (!user) return null; // logging out: the tabs guard is about to open Login

  const counts = Object.fromEntries(
    TABS.map((tb) => [tb.key, listings.filter((l) => tb.statuses.includes(l.status)).length])
  );
  const visible = listings.filter((l) => TABS.find((tb) => tb.key === tab).statuses.includes(l.status));
  const userLine = [user.department, user.year ? `Year ${user.year}` : null, user.hostel].filter(Boolean).join(' · ');

  // The 3 small buttons under a listing, depending on its status.
  function renderActions(listing) {
    if (busyId === listing.product_id) {
      return (
        <View style={styles.actionsBusy}>
          <ChasingCs size={24} />
        </View>
      );
    }
    const edit = { label: 'Edit', onPress: () => router.push(`/product/${listing.product_id}/edit`) };
    let actions = [];
    if (listing.status === 'Active') {
      actions = [{ label: 'Mark sold', primary: true, onPress: () => confirmSold(listing) },
        { label: 'Reserve', onPress: () => changeStatus(listing, 'Reserved') }, edit];
    } else if (listing.status === 'Reserved') {
      actions = [{ label: 'Mark sold', primary: true, onPress: () => confirmSold(listing) },
        { label: 'Make active', onPress: () => changeStatus(listing, 'Active') }, edit];
    } else if (listing.status === 'Expired') {
      actions = [{ label: 'Renew', primary: true, onPress: () => changeStatus(listing, 'Active') }, edit];
    } else if (listing.status === 'Hidden') {
      return <Text style={styles.note}>Hidden by an admin while a report is reviewed.</Text>;
    } else {
      return null; // Sold: nothing left to do
    }
    return (
      <View style={styles.actions}>
        {actions.map((a) => (
          <Pressable
            key={a.label}
            onPress={a.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [styles.action, a.primary && styles.actionPrimary, pressed && { opacity: 0.8 }]}
          >
            <Text style={[styles.actionText, a.primary && styles.actionTextPrimary]}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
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
      >
        {/* Profile card */}
        {/* Tap the card: see your public profile as other students see it (FR-2.3) */}
        <Pressable
          style={styles.profileCard}
          onPress={() => router.push(`/user/${user.user_id}`)}
          accessibilityRole="button"
          accessibilityLabel="View your public profile"
        >
          <Avatar name={user.name} imagePath={user.profile_image} size={60} />
          <View style={styles.flex}>
            <Text style={styles.name}>{user.name}</Text>
            {!!userLine && <Text style={styles.userLine}>{userLine}</Text>}
            <Text style={styles.verified}>Email verified</Text>
          </View>
          <Pressable style={styles.editButton} onPress={() => router.push('/edit-profile')} accessibilityRole="button">
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
        </Pressable>

        {/* My listings heading */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>My listings</Text>
          <Pressable onPress={() => router.navigate('/post')} hitSlop={8} accessibilityRole="button">
            <Text style={styles.newLink}>+ New</Text>
          </Pressable>
        </View>

        {/* Active / Reserved / Sold tabs */}
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((tb) => {
            const selected = tab === tb.key;
            return (
              <Pressable
                key={tb.key}
                onPress={() => setTab(tb.key)}
                style={[styles.tab, selected && styles.tabSelected]}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
                  {tb.label} ({counts[tb.key]})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* The listings in the chosen tab */}
        {loading ? (
          <>
            <ListingRowSkeleton />
            <ListingRowSkeleton />
          </>
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : visible.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="package" size={28} color={t.textMuted} />
            <Text style={styles.emptyText}>
              {tab === 'Active' ? 'Nothing for sale right now. Tap + New to sell something.' : `No ${tab.toLowerCase()} listings.`}
            </Text>
          </View>
        ) : (
          visible.map((listing) => (
            <View key={listing.product_id} style={styles.listingCard}>
              <Pressable
                style={styles.listingRow}
                onPress={() => router.push(`/product/${listing.product_id}`)}
                accessibilityRole="button"
              >
                <View style={styles.thumb}>
                  {listing.cover_image && <Image source={{ uri: imageUrl(listing.cover_image) }} style={styles.thumbImage} />}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.listingTitle} numberOfLines={1}>
                    {listing.title}
                  </Text>
                  <Text style={styles.listingPrice}>{formatPrice(listing.price)}</Text>
                  <Text style={styles.listingMeta}>
                    {listing.chat_count} {listing.chat_count === 1 ? 'chat' : 'chats'} · posted {timeAgo(listing.created_at)}
                  </Text>
                </View>
                <StatusBadge status={listing.status} />
              </Pressable>
              {renderActions(listing)}
            </View>
          ))
        )}

        {/* Account menu */}
        <View style={styles.menu}>
          <Pressable style={styles.menuRow} onPress={() => router.navigate('/wishlist')} accessibilityRole="button">
            <Text style={styles.menuText}>Wishlist</Text>
            <Text style={styles.menuValue}>{savedCount} saved</Text>
          </Pressable>
          <Pressable style={styles.menuRow} onPress={() => router.push('/notifications')} accessibilityRole="button">
            <Text style={styles.menuText}>Notifications</Text>
            <View style={styles.menuRight}>
              {unreadNotifications > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadNotifications > 99 ? '99+' : unreadNotifications} new</Text>
                </View>
              )}
              <Feather name="chevron-right" size={18} color={t.textMuted} />
            </View>
          </Pressable>
          <Pressable style={[styles.menuRow, styles.menuRowLast]} onPress={confirmLogout} accessibilityRole="button">
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Layout from Profile.dc.html, colours / font from the brand kit
const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.background },
  content: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 32 },
  flex: { flex: 1 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: spacing.lg,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xxl,
  },
  name: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  userLine: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted, marginTop: 2 },
  verified: { fontSize: 12, fontFamily: fonts.medium, color: t.success, marginTop: 2 },
  editButton: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.inputBorder,
    justifyContent: 'center',
  },
  editText: { fontSize: font.small, fontFamily: fonts.bold, color: t.text },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  newLink: { fontSize: font.small, fontFamily: fonts.bold, color: t.link, paddingVertical: 6 },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.md, backgroundColor: t.border },
  tab: { flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabSelected: { backgroundColor: t.surface },
  tabText: { fontSize: font.small, fontFamily: fonts.medium, color: t.textMuted },
  tabTextSelected: { fontFamily: fonts.bold, color: t.text },
  loading: { marginVertical: 30 },
  errorText: { fontSize: font.small, fontFamily: fonts.regular, color: t.danger, textAlign: 'center' },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: 24 },
  emptyText: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
  listingCard: {
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xl,
  },
  listingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: 64, height: 64, borderRadius: radius.md, overflow: 'hidden', backgroundColor: t.accentTint },
  thumbImage: { width: '100%', height: '100%' },
  listingTitle: { fontSize: 14, fontFamily: fonts.bold, color: t.text },
  listingPrice: { fontSize: 15, fontFamily: fonts.bold, color: t.price, marginTop: 3 },
  listingMeta: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted, marginTop: 3 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionsBusy: { height: 40, alignItems: 'center', justifyContent: 'center' },
  action: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.inputBorder,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPrimary: { backgroundColor: t.primary, borderColor: t.primary },
  actionText: { fontSize: font.small, fontFamily: fonts.medium, color: t.text },
  actionTextPrimary: { fontFamily: fonts.bold, color: t.onPrimary },
  note: { fontSize: 12, fontFamily: fonts.regular, color: t.danger },
  menu: { backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, borderRadius: radius.xl },
  menuRow: {
    height: 50,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: t.border,
  },
  menuRowLast: { borderBottomWidth: 0 },
  menuText: { fontSize: 14, fontFamily: fonts.medium, color: t.text },
  menuValue: { fontSize: 14, fontFamily: fonts.regular, color: t.textMuted },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  // Lime pill with dark-green text (brand: text on lime is dark green)
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: t.accent },
  badgeText: { fontSize: 11, fontFamily: fonts.bold, color: t.onAccent },
  logoutText: { fontSize: 14, fontFamily: fonts.bold, color: t.danger },
}));
