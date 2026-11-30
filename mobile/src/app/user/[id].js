// PUBLIC PROFILE  ->  route "/user/12"   (12 = user id)
// FR-2.3 what other students see: photo, name, department, year, hostel, member since,
// and their listings. NEVER email or phone (NFR-7) — the server doesn't even send them.
// Opened by tapping the seller on a product page, or the person's name in a chat.
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Avatar from '../../components/Avatar';
import Button from '../../components/Button';
import ProductCard from '../../components/ProductCard';
import ReportSheet from '../../components/ReportSheet';
import { LinkUpLoader } from '../../components/loaders';
import { getPublicProfile } from '../../services/profile';
import { getErrorMessage } from '../../services/api';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../theme';

const SPACER = { product_id: 'spacer' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getPublicProfile(id));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Reload when coming back (e.g. a listing was opened and changed).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const topBar = (
    <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
      <Pressable onPress={() => router.back()} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Back">
        <Feather name="chevron-left" size={26} color={t.text} />
      </Pressable>
      {data && !data.is_me && (
        <Pressable onPress={() => setReportOpen(true)} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Report user">
          <Feather name="flag" size={20} color={t.textMuted} />
        </Pressable>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.screen, styles.center]}>
        <LinkUpLoader size={96} onDark={t.mode === 'dark'} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.screen}>
        {topBar}
        <View style={[styles.center, styles.flex]}>
          <Feather name="user-x" size={32} color={t.textMuted} />
          <Text style={styles.muted}>{error || 'User not found'}</Text>
          <Button title="Try again" variant="secondary" onPress={load} />
        </View>
      </View>
    );
  }

  const { user, stats, products, is_me: isMe } = data;
  const since = new Date(user.member_since);
  const details = [user.department, user.year ? `Year ${user.year}` : null, user.hostel].filter(Boolean).join(' · ');
  const firstName = user.name.split(' ')[0];

  const header = (
    <View style={styles.header}>
      <Avatar name={user.name} imagePath={user.profile_image} size={88} />
      <Text style={styles.name}>{isMe ? `${user.name} (you)` : user.name}</Text>
      {!!details && <Text style={styles.details}>{details}</Text>}
      <Text style={styles.since}>
        Member since {MONTHS[since.getMonth()]} {since.getFullYear()}
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{stats.listings}</Text>
          <Text style={styles.statLabel}>For sale</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{stats.sold}</Text>
          <Text style={styles.statLabel}>Sold</Text>
        </View>
      </View>

      {isMe && <Button title="Edit profile" variant="secondary" onPress={() => router.push('/edit-profile')} />}

      <Text style={styles.sectionTitle}>{isMe ? 'Your listings' : `${firstName}'s listings`}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      {topBar}
      <FlatList
        data={products.length % 2 === 1 ? [...products, SPACER] : products}
        keyExtractor={(item) => String(item.product_id)}
        numColumns={2}
        ListHeaderComponent={header}
        renderItem={({ item }) =>
          item === SPACER ? (
            <View style={styles.flex} />
          ) : (
            <ProductCard product={item} showHeart={!isMe} onPress={() => router.push(`/product/${item.product_id}`)} />
          )
        }
        ListEmptyComponent={<Text style={[styles.muted, styles.emptyText]}>Nothing for sale right now.</Text>}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
      />

      {/* FR-7.1 Report this user */}
      <ReportSheet
        visible={reportOpen}
        title={`Report ${firstName}`}
        target={{ user_id: user.user_id }}
        onClose={() => setReportOpen(false)}
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.background },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xxl },
  muted: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.sm },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', gap: spacing.xs, paddingBottom: spacing.md },
  name: { fontSize: 22, fontFamily: fonts.bold, color: t.text, marginTop: spacing.sm, textAlign: 'center' },
  details: { fontSize: 14, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
  since: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    marginVertical: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: radius.xl,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontFamily: fonts.bold, color: t.text },
  statLabel: { fontSize: 12, fontFamily: fonts.medium, color: t.textMuted },
  statDivider: { width: 1, height: 32, backgroundColor: t.border },
  sectionTitle: { alignSelf: 'flex-start', fontSize: font.heading, fontFamily: fonts.bold, color: t.text, marginTop: spacing.md },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl * 2, gap: spacing.md },
  row: { gap: spacing.md },
  emptyText: { paddingVertical: spacing.xl },
}));
