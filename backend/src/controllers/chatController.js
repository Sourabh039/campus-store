// Chat controller: conversations and messages (M6).
// One conversation = one buyer + one listing (FR-6.1). The seller is the listing's seller.
// Real-time delivery (Socket.IO) lives in src/socket/ and reuses saveMessage() and markRead() below.
const pool = require('../config/db');
const { emitToUser } = require('../socket/io');
const { pushChatMessage } = require('../utils/push');

const MAX_MESSAGE_LENGTH = 1000;
const PAGE_SIZE = 30;

function readId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// True if either user has blocked the other (FR-6.4).
async function isBlockedBetween(userA, userB) {
  const [rows] = await pool.query(
    `SELECT 1 FROM blocked_users
     WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
     LIMIT 1`,
    [userA, userB, userB, userA]
  );
  return rows.length > 0;
}

// Loads a conversation and checks the user is the buyer or the seller in it.
// Returns { conversation } or { status, message } for the error reply.
async function findMyConversation(idText, user) {
  const id = readId(idText);
  if (!id) return { status: 400, message: 'Invalid chat id' };
  const [rows] = await pool.query('SELECT * FROM conversations WHERE conversation_id = ?', [id]);
  const conv = rows[0];
  if (!conv) return { status: 404, message: 'Chat not found' };
  if (conv.buyer_id !== user.user_id && conv.seller_id !== user.user_id) {
    // Not your chat. Say "not found" so nobody can guess which chats exist.
    return { status: 404, message: 'Chat not found' };
  }
  return { conversation: conv };
}

// Marks the other person's messages in this chat as read, and tells them live
// (so their screen can show "Seen").
async function markRead(conv, me) {
  const [result] = await pool.query(
    'UPDATE messages SET is_read = TRUE WHERE conversation_id = ? AND sender_id <> ? AND is_read = FALSE',
    [conv.conversation_id, me]
  );
  if (result.affectedRows > 0) {
    const otherId = conv.buyer_id === me ? conv.seller_id : conv.buyer_id;
    emitToUser(otherId, 'chat:read', { conversation_id: conv.conversation_id });
  }
}

// Saves one message. Used by Socket.IO ('message:send') and the REST route.
// Returns { saved, receiverId } on success, or { status, message } for the error reply.
async function saveMessage(conversationIdText, user, contentText) {
  const found = await findMyConversation(conversationIdText, user);
  if (!found.conversation) return found;
  const conv = found.conversation;

  const content = String(contentText || '').trim();
  if (!content) return { status: 400, message: 'Message cannot be empty' };
  if (content.length > MAX_MESSAGE_LENGTH) {
    return { status: 400, message: `Message must be ${MAX_MESSAGE_LENGTH} characters or less` };
  }

  const otherId = conv.buyer_id === user.user_id ? conv.seller_id : conv.buyer_id;
  if (await isBlockedBetween(user.user_id, otherId)) {
    return { status: 403, message: 'You cannot send messages in this chat' };
  }

  const [result] = await pool.query(
    'INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)',
    [conv.conversation_id, user.user_id, content]
  );
  await pool.query('UPDATE conversations SET last_message_at = NOW() WHERE conversation_id = ?', [
    conv.conversation_id,
  ]);
  const [rows] = await pool.query(
    'SELECT message_id, conversation_id, sender_id, content, is_read, sent_at FROM messages WHERE message_id = ?',
    [result.insertId]
  );
  const saved = { ...rows[0], is_read: Boolean(rows[0].is_read) };
  return { saved, receiverId: otherId };
}

// FR-6.1 Start a chat about a listing (or open the one that already exists).
// POST /api/chats   Body: { product_id }
async function startChat(req, res, next) {
  try {
    const productId = readId((req.body || {}).product_id);
    if (!productId) return res.status(400).json({ message: 'product_id is required' });

    const [rows] = await pool.query(
      `SELECT p.product_id, p.seller_id, p.status, u.is_blocked
       FROM products p JOIN users u ON u.user_id = p.seller_id
       WHERE p.product_id = ?`,
      [productId]
    );
    const product = rows[0];
    if (!product || product.status === 'Hidden' || product.is_blocked) {
      return res.status(404).json({ message: 'This listing is not available' });
    }
    if (product.seller_id === req.user.user_id) {
      return res.status(400).json({ message: "You can't chat about your own listing" });
    }

    // Already chatting about this listing? Open that chat (even if the item has sold since).
    const [existing] = await pool.query(
      'SELECT conversation_id FROM conversations WHERE product_id = ? AND buyer_id = ?',
      [productId, req.user.user_id]
    );
    if (existing.length > 0) {
      return res.json({ conversation_id: existing[0].conversation_id, created: false });
    }

    if (product.status === 'Sold') {
      return res.status(400).json({ message: 'This item is already sold' });
    }
    if (await isBlockedBetween(req.user.user_id, product.seller_id)) {
      return res.status(403).json({ message: 'You cannot chat with this seller' });
    }

    try {
      const [result] = await pool.query(
        'INSERT INTO conversations (product_id, buyer_id, seller_id) VALUES (?, ?, ?)',
        [productId, req.user.user_id, product.seller_id]
      );
      return res.status(201).json({ conversation_id: result.insertId, created: true });
    } catch (err) {
      // Two taps at the same moment: the UNIQUE key (product_id, buyer_id) stops a duplicate.
      if (err.code === 'ER_DUP_ENTRY') {
        const [again] = await pool.query(
          'SELECT conversation_id FROM conversations WHERE product_id = ? AND buyer_id = ?',
          [productId, req.user.user_id]
        );
        return res.json({ conversation_id: again[0].conversation_id, created: false });
      }
      throw err;
    }
  } catch (err) {
    return next(err);
  }
}

// FR-6.3 My chats, newest activity first, with the last message and unread count.
// GET /api/chats?filter=all|buying|selling
// Chats with no messages yet are only shown to the buyer who opened them.
async function listChats(req, res, next) {
  try {
    const me = req.user.user_id;
    const filter = String(req.query.filter || 'all');
    if (!['all', 'buying', 'selling'].includes(filter)) {
      return res.status(400).json({ message: 'filter must be all, buying or selling' });
    }
    // Each version uses my id twice, so the list of values below stays the same.
    const whoCondition = {
      all: '(c.buyer_id = ? OR c.seller_id = ?)',
      buying: '(c.buyer_id = ? AND ? IS NOT NULL)',
      selling: '(c.seller_id = ? AND ? IS NOT NULL)',
    }[filter];

    const [rows] = await pool.query(
      `SELECT c.conversation_id, c.product_id, c.buyer_id, c.created_at, c.last_message_at,
              p.title AS product_title, p.price AS product_price, p.status AS product_status,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id ORDER BY pi.sort_order LIMIT 1) AS product_image,
              o.user_id AS other_id, o.name AS other_name, o.profile_image AS other_image,
              lm.content AS last_message, lm.sender_id AS last_sender_id, lm.sent_at AS last_sent_at,
              (SELECT COUNT(*) FROM messages um
                WHERE um.conversation_id = c.conversation_id
                  AND um.sender_id <> ? AND um.is_read = FALSE) AS unread
       FROM conversations c
       JOIN products p ON p.product_id = c.product_id
       JOIN users o ON o.user_id = IF(c.buyer_id = ?, c.seller_id, c.buyer_id)
       LEFT JOIN messages lm ON lm.message_id = (
         SELECT m.message_id FROM messages m
         WHERE m.conversation_id = c.conversation_id
         ORDER BY m.sent_at DESC, m.message_id DESC LIMIT 1)
       WHERE ${whoCondition}
         AND (c.last_message_at IS NOT NULL OR c.buyer_id = ?)
       ORDER BY COALESCE(c.last_message_at, c.created_at) DESC, c.conversation_id DESC`,
      [me, me, me, me, me]
    );

    const chats = rows.map((r) => ({
      conversation_id: r.conversation_id,
      role: r.buyer_id === me ? 'buying' : 'selling',
      product: {
        product_id: r.product_id,
        title: r.product_title,
        price: Number(r.product_price),
        status: r.product_status,
        image: r.product_image,
      },
      other_user: { user_id: r.other_id, name: r.other_name, profile_image: r.other_image },
      last_message: r.last_message
        ? { content: r.last_message, sent_at: r.last_sent_at, is_mine: r.last_sender_id === me }
        : null,
      unread: Number(r.unread),
      updated_at: r.last_message_at || r.created_at,
    }));
    const totalUnread = chats.reduce((sum, c) => sum + c.unread, 0);
    return res.json({ chats, total_unread: totalUnread });
  } catch (err) {
    return next(err);
  }
}

// Messages of one chat (oldest first), plus who / what the chat is about.
// Opening a chat marks the other person's messages as read.
// GET /api/chats/:id/messages?before=<message_id>   (older pages for scrolling up)
async function getMessages(req, res, next) {
  try {
    const found = await findMyConversation(req.params.id, req.user);
    if (!found.conversation) return res.status(found.status).json({ message: found.message });
    const conv = found.conversation;
    const me = req.user.user_id;

    const before = req.query.before ? readId(req.query.before) : null;
    if (req.query.before && !before) return res.status(400).json({ message: 'Invalid before id' });

    // Newest PAGE_SIZE (+1 to know if there are older ones), then turn into oldest-first.
    const [rows] = await pool.query(
      `SELECT message_id, sender_id, content, is_read, sent_at FROM messages
       WHERE conversation_id = ? ${before ? 'AND message_id < ?' : ''}
       ORDER BY message_id DESC LIMIT ?`,
      before ? [conv.conversation_id, before, PAGE_SIZE + 1] : [conv.conversation_id, PAGE_SIZE + 1]
    );
    const hasMore = rows.length > PAGE_SIZE;
    const messages = rows
      .slice(0, PAGE_SIZE)
      .reverse()
      .map((m) => ({ ...m, is_read: Boolean(m.is_read), is_mine: m.sender_id === me }));

    await markRead(conv, me);

    // Header info for the chat room (public info only, NFR-7).
    const otherId = conv.buyer_id === me ? conv.seller_id : conv.buyer_id;
    const [[info]] = await pool.query(
      `SELECT p.product_id, p.title, p.price, p.status,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id ORDER BY pi.sort_order LIMIT 1) AS image,
              u.user_id, u.name, u.profile_image, u.department
       FROM products p, users u
       WHERE p.product_id = ? AND u.user_id = ?`,
      [conv.product_id, otherId]
    );
    const blocked = await isBlockedBetween(me, otherId);
    // Did *I* block them? (then the app offers "Unblock")
    const [mine] = await pool.query('SELECT 1 FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?', [
      me,
      otherId,
    ]);

    return res.json({
      conversation: {
        conversation_id: conv.conversation_id,
        role: conv.buyer_id === me ? 'buying' : 'selling',
        product: { product_id: info.product_id, title: info.title, price: Number(info.price), status: info.status, image: info.image },
        other_user: { user_id: info.user_id, name: info.name, profile_image: info.profile_image, department: info.department },
        can_send: !blocked,
        blocked_by_me: mine.length > 0,
      },
      messages,
      hasMore,
    });
  } catch (err) {
    return next(err);
  }
}

// FR-6.2 Send a message (stored in the database). The app normally sends over the
// socket; this REST route is the backup when the live connection is down.
// POST /api/chats/:id/messages   Body: { content }
async function sendMessage(req, res, next) {
  try {
    const result = await saveMessage(req.params.id, req.user, (req.body || {}).content);
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    emitToUser(result.receiverId, 'message:new', { message: { ...result.saved, is_mine: false } });
    pushChatMessage(result.saved, req.user.name, result.receiverId); // FR-6.5 if not in the app
    return res.status(201).json({ message: { ...result.saved, is_mine: true } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { startChat, listChats, getMessages, sendMessage, saveMessage, markRead, findMyConversation };
