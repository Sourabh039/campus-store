// ChatRow: one conversation in the Chats list (mockup: Chats.dc.html).
//   [avatar + small item photo]  Name                       4:12 pm
//                                Item title · ₹650
//                                Last message ...               (2)
// Chats with unread messages sit on a white card, with a lime count badge.
import { Image, Pressable, Text, View } from 'react-native';
import Avatar from './Avatar';
import { chatListTime, formatPrice, imageUrl } from '../utils/format';
import { fonts, makeStyles, radius, spacing, useAppTheme } from '../theme';

export default function ChatRow({ chat, onPress }) {
  const t = useAppTheme();
  const styles = useStyles();
  const unread = chat.unread > 0;
  const { product, other_user: other, last_message: last } = chat;

  // "Scientific calculator · ₹650" (+ "· Sold" when it is no longer for sale)
  const itemLine = [product.title, formatPrice(product.price), product.status !== 'Active' ? product.status : null]
    .filter(Boolean)
    .join(' · ');

  let preview = 'No messages yet. Say hi!';
  if (last) preview = last.is_mine ? `You: ${last.content}` : last.content;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, unread && styles.rowUnread, pressed && { backgroundColor: t.surfaceAlt }]}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${other.name} about ${product.title}${unread ? `, ${chat.unread} unread` : ''}`}
    >
      <View>
        <Avatar name={other.name} imagePath={other.profile_image} size={48} />
        {/* Small photo of the item, on the corner of the avatar */}
        <View style={styles.thumbWrap}>
          {product.image ? (
            <Image source={{ uri: imageUrl(product.image) }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, { backgroundColor: t.accentTint }]} />
          )}
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={styles.name} numberOfLines={1}>
            {other.name}
          </Text>
          <Text style={[styles.time, unread && styles.timeUnread]}>{chatListTime(chat.updated_at)}</Text>
        </View>
        <Text style={styles.item} numberOfLines={1}>
          {itemLine}
        </Text>
        <View style={styles.bottomLine}>
          <Text style={[styles.preview, unread && styles.previewUnread]} numberOfLines={1}>
            {preview}
          </Text>
          {unread && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{chat.unread > 99 ? '99+' : chat.unread}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xl,
  },
  rowUnread: { backgroundColor: t.surface },
  thumbWrap: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: t.surface,
    backgroundColor: t.surface,
  },
  thumb: { width: 24, height: 24, borderRadius: 5 },
  body: { flex: 1, gap: 3 },
  topLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1, fontSize: 16, fontFamily: fonts.bold, color: t.text },
  time: { fontSize: 12, fontFamily: fonts.regular, color: t.textMuted },
  timeUnread: { fontFamily: fonts.medium, color: t.text },
  item: { fontSize: 13, fontFamily: fonts.medium, color: t.textMuted },
  bottomLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  preview: { flex: 1, fontSize: 14, fontFamily: fonts.regular, color: t.textMuted },
  previewUnread: { color: t.text },
  // Lime badge with dark-green number (brand: text on lime is dark green)
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: t.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, fontFamily: fonts.bold, color: t.onAccent },
}));
