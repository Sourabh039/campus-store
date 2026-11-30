// CHAT ROOM  ->  route "/chat/123"   (123 = conversation id)
// FR-6.2 real-time messages. Mockup: docs/ui-design/ChatRoom.dc.html
//
// How it works:
//   1. Load the newest 30 messages with GET /api/chats/:id/messages (this also marks them read).
//   2. Send with the live connection (useChat().sendMessage). The message shows straight away
//      as "Sending…" and is swapped for the saved one when the server confirms.
//   3. New messages from the other person arrive live ('message:new'), and "Seen"
//      appears under my last message when they read it ('chat:read').
//   4. Scroll up to load older messages.
//
// The list is "inverted": item 0 (the newest message) sits at the BOTTOM, like every chat app.
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import Avatar from '../../components/Avatar';
import Button from '../../components/Button';
import ReportSheet from '../../components/ReportSheet';
import { ChasingCs, LinkUpLoader } from '../../components/loaders';
import { useChat, useChatEvent } from '../../context/ChatContext';
import { getMessages } from '../../services/chats';
import { blockUser, unblockUser } from '../../services/reports';
import { getErrorMessage } from '../../services/api';
import { chatDayLabel, clockTime, formatPrice, imageUrl, sameDay } from '../../utils/format';
import { fonts, font, makeStyles, radius, spacing, useAppTheme } from '../../theme';

const MAX_LENGTH = 1000; // same limit as the server

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams();
  const conversationId = Number(id);
  const router = useRouter();
  const t = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { sendMessage, markRead, checkOnline, setOpenChat, refreshUnread } = useChat();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]); // NEWEST FIRST (for the inverted list)
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [online, setOnline] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const otherId = conversation ? conversation.other_user.user_id : null;

  const load = useCallback(async () => {
    try {
      const data = await getMessages(conversationId);
      setConversation(data.conversation);
      setMessages(data.messages.slice().reverse());
      setHasMore(data.hasMore);
      setError('');
      refreshUnread(); // opening the chat marked its messages read
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [conversationId, refreshUnread]);

  useEffect(() => {
    load();
  }, [load]);

  // Tell ChatContext which chat is open, so messages here don't count as unread on the tab.
  useEffect(() => {
    setOpenChat(conversationId);
    return () => setOpenChat(null);
  }, [conversationId, setOpenChat]);

  // "Online" in the header: ask once, then follow live updates.
  useEffect(() => {
    if (otherId) checkOnline(otherId).then(setOnline);
  }, [otherId, checkOnline]);

  // ---- Live events ----
  useChatEvent('message:new', ({ message }) => {
    if (message.conversation_id !== conversationId) return; // a message for another chat
    setMessages((prev) => (prev.some((m) => m.message_id === message.message_id) ? prev : [message, ...prev]));
    if (!message.is_mine) markRead(conversationId); // I'm looking at it, so it's read
  });
  useChatEvent('chat:read', ({ conversation_id: readId }) => {
    if (readId !== conversationId) return;
    setMessages((prev) => prev.map((m) => (m.is_mine ? { ...m, is_read: true } : m)));
  });
  useChatEvent('presence', ({ user_id: userId, online: isOnline }) => {
    if (userId === otherId) setOnline(isOnline);
  });
  // Connection came back (e.g. Wi-Fi dropped): fetch anything we missed (NFR-10).
  useChatEvent('connect', () => {
    load();
    if (otherId) checkOnline(otherId).then(setOnline);
  });

  // Scrolled to the top: load the next 30 older messages.
  async function loadOlder() {
    if (!hasMore || loadingOlder || messages.length === 0) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[messages.length - 1];
      const data = await getMessages(conversationId, oldest.message_id);
      setMessages((prev) => [...prev, ...data.messages.slice().reverse()]);
      setHasMore(data.hasMore);
    } catch {
      // Ignore; scrolling up again tries again.
    } finally {
      setLoadingOlder(false);
    }
  }

  async function send() {
    const content = text.trim();
    if (!content) return;
    // Show it straight away as "Sending…" (a temporary id until the server saves it).
    const temp = { message_id: `temp-${Date.now()}`, content, is_mine: true, sent_at: new Date().toISOString(), pending: true };
    setMessages((prev) => [temp, ...prev]);
    setText('');
    try {
      const saved = await sendMessage(conversationId, content);
      setMessages((prev) => prev.map((m) => (m.message_id === temp.message_id ? saved : m)));
    } catch (err) {
      // Not sent: take it out of the list and put the text back in the box.
      setMessages((prev) => prev.filter((m) => m.message_id !== temp.message_id));
      setText(content);
      // Errors from the API (backup route) vs. errors from the live connection
      Alert.alert('Message not sent', err.isAxiosError ? getErrorMessage(err) : err.message);
    }
  }

  // FR-6.4 Block: neither of you can send new messages until you unblock.
  function confirmBlock() {
    const name = conversation.other_user.name;
    Alert.alert(`Block ${name}?`, `You and ${name} won't be able to send each other messages. You can unblock later.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          try {
            await blockUser(conversation.other_user.user_id);
            setConversation((c) => ({ ...c, can_send: false, blocked_by_me: true }));
          } catch (err) {
            Alert.alert('Could not block', getErrorMessage(err));
          }
        },
      },
    ]);
  }

  async function unblock() {
    try {
      await unblockUser(conversation.other_user.user_id);
      load(); // can_send comes from the server (they might have blocked me too)
    } catch (err) {
      Alert.alert('Could not unblock', getErrorMessage(err));
    }
  }

  function openMenu() {
    Alert.alert(conversation.other_user.name, null, [
      { text: 'View listing', onPress: () => router.push(`/product/${conversation.product.product_id}`) },
      conversation.blocked_by_me
        ? { text: 'Unblock user', onPress: unblock }
        : { text: 'Block user', style: 'destructive', onPress: confirmBlock },
      { text: 'Report chat', onPress: () => setReportOpen(true) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  const backButton = (
    <Pressable onPress={() => router.back()} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Back">
      <Feather name="chevron-left" size={26} color={t.text} />
    </Pressable>
  );

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <LinkUpLoader size={96} onDark={t.mode === 'dark'} />
      </View>
    );
  }

  if (error || !conversation) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.headerRow}>{backButton}</View>
        <View style={styles.center}>
          <Feather name="alert-circle" size={32} color={t.textMuted} />
          <Text style={styles.noteText}>{error || 'Chat not found'}</Text>
          <Button title="Try again" variant="secondary" onPress={load} />
        </View>
      </View>
    );
  }

  const { other_user: other, product, role } = conversation;
  const subtitle = online ? 'Online' : [role === 'buying' ? 'Seller' : 'Buyer', other.department].filter(Boolean).join(' · ');
  const lastMineId = (messages.find((m) => m.is_mine) || {}).message_id; // "Seen" goes under this one
  const canSendNow = text.trim().length > 0;

  function renderMessage({ item, index }) {
    const older = messages[index + 1];
    const showDay = !older || !sameDay(older.sent_at, item.sent_at);
    let meta = clockTime(item.sent_at);
    if (item.pending) meta = 'Sending…';
    else if (item.message_id === lastMineId && item.is_read) meta += ' · Seen';

    return (
      <View>
        {showDay && (
          <View style={styles.dayPill}>
            <Text style={styles.dayText}>{chatDayLabel(item.sent_at)}</Text>
          </View>
        )}
        <View style={[styles.bubbleWrap, item.is_mine ? styles.mineWrap : styles.theirsWrap]}>
          <View style={[styles.bubble, item.is_mine ? styles.mine : styles.theirs, item.pending && styles.pending]}>
            <Text style={item.is_mine ? styles.mineText : styles.theirsText} selectable>
              {item.content}
            </Text>
          </View>
          <Text style={styles.meta}>{meta}</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Header: back, the other person, ⋮ menu */}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <View style={styles.headerRow}>
          {backButton}
          {/* Tap the person: their public profile (FR-2.3) */}
          <Pressable
            style={styles.person}
            onPress={() => router.push(`/user/${other.user_id}`)}
            accessibilityRole="button"
            accessibilityLabel={`View ${other.name}'s profile`}
          >
            <Avatar name={other.name} imagePath={other.profile_image} size={40} />
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={1}>
                {other.name}
              </Text>
              <Text style={[styles.subtitle, online && styles.online]} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={openMenu} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="More options">
            <Feather name="more-vertical" size={22} color={t.text} />
          </Pressable>
        </View>

        {/* The item this chat is about; tap to open it */}
        <Pressable
          style={styles.product}
          onPress={() => router.push(`/product/${product.product_id}`)}
          accessibilityRole="button"
          accessibilityLabel={`View listing ${product.title}`}
        >
          {product.image ? (
            <Image source={{ uri: imageUrl(product.image) }} style={styles.productImage} />
          ) : (
            <View style={[styles.productImage, { backgroundColor: t.accentTint }]} />
          )}
          <View style={styles.flex}>
            <Text style={styles.productTitle} numberOfLines={1}>
              {product.title}
            </Text>
            <Text style={styles.productPrice}>
              {formatPrice(product.price)}
              {product.status !== 'Active' && <Text style={styles.productStatus}>  ·  {product.status}</Text>}
            </Text>
          </View>
          <Text style={styles.view}>View</Text>
        </Pressable>
      </View>

      {/* Messages */}
      {messages.length === 0 ? (
        <View style={styles.center}>
          <Feather name="message-circle" size={32} color={t.textMuted} />
          <Text style={styles.noteText}>
            {role === 'buying'
              ? `Say hi to ${other.name.split(' ')[0]} and ask about the item.`
              : 'No messages yet.'}
          </Text>
        </View>
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => String(m.message_id)}
          renderItem={renderMessage}
          onEndReached={loadOlder}
          onEndReachedThreshold={0.3}
          // In an inverted list the "footer" is at the TOP: a small loader while older ones load
          ListFooterComponent={loadingOlder ? <ChasingCs size={24} style={styles.olderLoader} /> : null}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        />
      )}

      {/* Type + send (or a note if messaging is not allowed, FR-6.4) */}
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 10 }]}>
        {conversation.can_send ? (
          <>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Type a message"
              placeholderTextColor={t.placeholder}
              multiline
              maxLength={MAX_LENGTH}
              accessibilityLabel="Message"
            />
            <Pressable
              onPress={send}
              disabled={!canSendNow}
              style={({ pressed }) => [
                styles.sendButton,
                pressed && { backgroundColor: t.primaryPressed },
                !canSendNow && styles.sendDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Feather name="send" size={20} color={t.onPrimary} />
            </Pressable>
          </>
        ) : conversation.blocked_by_me ? (
          <View style={styles.blockedRow}>
            <Text style={[styles.noteText, styles.flex]}>You blocked {other.name.split(' ')[0]}.</Text>
            <Pressable onPress={unblock} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.view}>Unblock</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={[styles.noteText, styles.flex]}>You can't send messages in this chat.</Text>
        )}
      </View>

      {/* FR-6.6 Report this chat (reports the other person) */}
      <ReportSheet
        visible={reportOpen}
        title={`Report ${other.name.split(' ')[0]}`}
        target={{ conversation_id: conversationId }}
        onClose={() => setReportOpen(false)}
      />
    </KeyboardAvoidingView>
  );
}

// Layout from ChatRoom.dc.html, colours / font from the brand kit
const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xxl, backgroundColor: t.background },
  noteText: { fontSize: font.body, lineHeight: 22, fontFamily: fonts.regular, color: t.textMuted, textAlign: 'center' },

  header: {
    backgroundColor: t.surface,
    borderBottomWidth: 1,
    borderBottomColor: t.border,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { fontSize: 17, fontFamily: fonts.bold, color: t.text },
  subtitle: { fontSize: font.small, fontFamily: fonts.regular, color: t.textMuted },
  online: { fontFamily: fonts.medium, color: t.success },

  product: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    paddingRight: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: t.background,
  },
  productImage: { width: 44, height: 44, borderRadius: radius.sm },
  productTitle: { fontSize: 14, fontFamily: fonts.medium, color: t.text },
  productPrice: { fontSize: 15, fontFamily: fonts.bold, color: t.price, marginTop: 2 },
  productStatus: { fontSize: 12, fontFamily: fonts.medium, color: t.textMuted },
  view: { fontSize: 14, fontFamily: fonts.bold, color: t.link },

  listContent: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  olderLoader: { alignSelf: 'center', marginVertical: spacing.md },
  dayPill: {
    alignSelf: 'center',
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: t.surfaceAlt,
  },
  dayText: { fontSize: 12, fontFamily: fonts.medium, color: t.textMuted },
  bubbleWrap: { maxWidth: '80%', marginVertical: 5 },
  mineWrap: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  theirsWrap: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.xxl },
  mine: { backgroundColor: t.chatMine, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: t.chatTheirs, borderWidth: 1, borderColor: t.border, borderBottomLeftRadius: 6 },
  pending: { opacity: 0.6 },
  mineText: { fontSize: font.body, lineHeight: 21, fontFamily: fonts.regular, color: t.chatMineText },
  theirsText: { fontSize: font.body, lineHeight: 21, fontFamily: fonts.regular, color: t.chatTheirsText },
  meta: { fontSize: 11, fontFamily: fonts.regular, color: t.textMuted, marginTop: 3, marginHorizontal: 2 },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    backgroundColor: t.surface,
    borderTopWidth: 1,
    borderTopColor: t.border,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    paddingHorizontal: 18,
    paddingTop: 13,
    paddingBottom: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: t.inputBorder,
    backgroundColor: t.background,
    fontSize: font.body,
    fontFamily: fonts.regular,
    color: t.text,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: t.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.45 },
  blockedRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
}));
