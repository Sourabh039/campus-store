// NOTIFICATIONS  ->  route "/notifications"  (opened from Profile)
// FR-9.1 my notifications, newest first; unread ones are highlighted.
// FR-9.2 e.g. "Your listing ... was hidden after several reports".
// Data: GET /api/notifications. Opening this screen marks them all as read.
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';
import { ChatRowSkeleton } from '../components/loaders';
import { useChat, useChatEvent } from '../context/ChatContext';
import { getNotifications, markAllNotificationsRead } from '../services/notifications';
import { getErrorMessage } from '../services/api';
import { timeAgo } from '../utils/format';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../theme';

// An icon for each kind of notification (anything new gets the bell).
const ICONS = {
  listing_hidden: 'eye-off',
  listing_removed: 'trash-2',
  listing_restored: 'eye',
  listing_expired: 'clock',
  report_resolved: 'check-circle',
  warning: 'alert-triangle',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { setUnreadNotifications } = useChat();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getNotifications();
      setItems(data.notifications); // still shows which ones were unread this time
      setError('');
      if (data.unread > 0) {
        await markAllNotificationsRead();
        setUnreadNotifications(0); // clears the badge on the Profile tab
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnreadNotifications]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // A new one arrives while this screen is open: show it on top, already counted as seen.
  useChatEvent('notification:new', ({ notification }) => {
    setItems((prev) => [notification, ...prev]);
    markAllNotificationsRead().catch(() => {});
    setUnreadNotifications(0);
  });

  function renderItem({ item }) {
    return (
      <View style={[styles.row, !item.is_read && styles.rowUnread]}>
        <View style={styles.iconCircle}>
          <Feather name={ICONS[item.type] || 'bell'} size={18} color={t.primary700} />
        </View>
        <View style={styles.flex}>
          <Text style={[styles.message, !item.is_read && styles.messageUnread]}>{item.message}</Text>
          <Text style={styles.time}>{timeAgo(item.created_at)}</Text>
        </View>
        {!item.is_read && <View style={styles.dot} accessibilityLabel="New" />}
      </View>
    );
  }

  function renderEmpty() {
    if (loading) {
      return (
        <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading notifications">
          {[0, 1, 2, 3].map((i) => (
            <ChatRowSkeleton key={i} />
          ))}
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.empty}>
          <Feather name="wifi-off" size={32} color={t.textMuted} />
          <Text style={styles.emptyText}>{error}</Text>
          <Button title="Try again" variant="secondary" onPress={load} />
        </View>
      );
    }
    return (
      <View style={styles.empty}>
        <Feather name="bell" size={32} color={t.textMuted} />
        <Text style={styles.emptyTitle}>No notifications</Text>
        <Text style={styles.emptyText}>Updates about your listings and reports show up here.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Notifications" icon="chevron-left" closeLabel="Back" onClose={() => router.back()} />
      <FlatList
        data={loading ? [] : items}
        keyExtractor={(n) => String(n.notification_id)}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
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
  safe: { flex: 1, backgroundColor: t.surface },
  flex: { flex: 1 },
  listContent: { flexGrow: 1, padding: spacing.md, gap: spacing.xs, backgroundColor: t.background },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: 14,
    borderRadius: radius.xl,
  },
  rowUnread: { backgroundColor: t.surface },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: t.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { fontSize: font.body, lineHeight: 21, fontFamily: fonts.regular, color: t.textMuted },
  messageUnread: { fontFamily: fonts.medium, color: t.text },
  time: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted, marginTop: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: t.accent, marginTop: 6 },
  empty: { alignItems: 'center', gap: spacing.md, paddingTop: 60, paddingHorizontal: spacing.xl },
  emptyTitle: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  emptyText: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
}));
