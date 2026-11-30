// CHATS LIST  ->  route "/chats"  (tab 4)
// FR-6.3 my conversations: the other person, the item, last message, time, unread count.
// Mockup: docs/ui-design/Chats.dc.html   Data: GET /api/chats?filter=all|buying|selling
// The list updates by itself when a new message arrives (live event 'message:new').
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Chip from '../../components/Chip';
import ChatRow from '../../components/ChatRow';
import Button from '../../components/Button';
import { ChatRowSkeleton } from '../../components/loaders';
import { useChat, useChatEvent } from '../../context/ChatContext';
import { getChats } from '../../services/chats';
import { getErrorMessage } from '../../services/api';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../theme';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'buying', label: 'Buying' },
  { value: 'selling', label: 'Selling' },
];

export default function ChatsScreen() {
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const { refreshUnread } = useChat();

  const [filter, setFilter] = useState('all');
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(
    async (which = filter) => {
      try {
        const data = await getChats(which);
        setChats(data.chats);
        setError('');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
      refreshUnread(); // keep the number on the tab right
    },
    [filter, refreshUnread]
  );

  // Reload every time the tab is opened (e.g. after reading a chat).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // A message arrived (or the connection came back): reload the list.
  useChatEvent('message:new', () => load());
  useChatEvent('connect', () => load());

  function changeFilter(value) {
    if (value === filter) return;
    setLoading(true);
    setFilter(value); // `load` changes with the filter, so useFocusEffect above loads again
  }

  // Search inside my chats by person or item name (done on the phone, no server call).
  const words = search.trim().toLowerCase();
  const visible = words
    ? chats.filter((c) => `${c.other_user.name} ${c.product.title}`.toLowerCase().includes(words))
    : chats;

  function renderEmpty() {
    if (loading) {
      return (
        <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading chats">
          {[0, 1, 2, 3, 4].map((i) => (
            <ChatRowSkeleton key={i} />
          ))}
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.message}>
          <Feather name="wifi-off" size={32} color={t.textMuted} />
          <Text style={styles.messageText}>{error}</Text>
          <Button title="Try again" variant="secondary" onPress={() => load()} />
        </View>
      );
    }
    if (words) {
      return (
        <View style={styles.message}>
          <Text style={styles.messageText}>No chats match "{search.trim()}".</Text>
        </View>
      );
    }
    const emptyText = {
      all: 'When you message a seller, or a buyer messages you, the chat shows up here.',
      buying: 'Find something on Home and tap "Chat with seller".',
      selling: 'When a buyer messages you about your listing, it shows up here.',
    }[filter];
    return (
      <View style={styles.message}>
        <Feather name="message-square" size={32} color={t.textMuted} />
        <Text style={styles.messageTitle}>No chats yet</Text>
        <Text style={styles.messageText}>{emptyText}</Text>
        {filter !== 'selling' && <Button title="Browse listings" onPress={() => router.navigate('/home')} />}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Chats</Text>
        <Pressable
          style={styles.roundButton}
          onPress={() => {
            setSearchOpen((open) => !open);
            setSearch('');
          }}
          accessibilityRole="button"
          accessibilityLabel={searchOpen ? 'Close search' : 'Search chats'}
        >
          <Feather name={searchOpen ? 'x' : 'search'} size={20} color={t.text} />
        </Pressable>
      </View>

      {searchOpen && (
        <View style={styles.searchBox}>
          <Feather name="search" size={18} color={t.placeholder} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name or item"
            placeholderTextColor={t.placeholder}
            autoFocus
            returnKeyType="search"
          />
        </View>
      )}

      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => changeFilter(f.value)} />
        ))}
      </View>

      <FlatList
        data={loading ? [] : visible}
        keyExtractor={(c) => String(c.conversation_id)}
        renderItem={({ item }) => <ChatRow chat={item} onPress={() => router.push(`/chat/${item.conversation_id}`)} />}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  title: { fontSize: font.title, fontFamily: fonts.bold, color: t.text },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.inputBorder,
    backgroundColor: t.surface,
  },
  searchInput: { flex: 1, fontSize: font.body, fontFamily: fonts.regular, color: t.text, paddingVertical: 0 },
  chips: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl, gap: 2, flexGrow: 1 },
  message: { alignItems: 'center', gap: spacing.md, paddingTop: 60, paddingHorizontal: spacing.xl },
  messageTitle: { fontSize: font.heading, fontFamily: fonts.bold, color: t.text },
  messageText: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },
}));
