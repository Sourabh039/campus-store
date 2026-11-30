// Chat API calls (REST). Live sending / receiving is in context/ChatContext.js.
import api from './api';

// FR-6.1 Start a chat about a listing, or open the one that already exists.
// Returns the conversation id.
export async function startChat(productId) {
  const res = await api.post('/chats', { product_id: productId });
  return res.data.conversation_id;
}

// FR-6.3 My chats. filter = 'all' | 'buying' | 'selling'
// Returns { chats, total_unread }
export async function getChats(filter = 'all') {
  const res = await api.get('/chats', { params: { filter } });
  return res.data;
}

// One chat: { conversation, messages (oldest first), hasMore }.
// beforeId = load the messages older than this one (scrolling up).
export async function getMessages(conversationId, beforeId) {
  const res = await api.get(`/chats/${conversationId}/messages`, {
    params: beforeId ? { before: beforeId } : {},
  });
  return res.data;
}

// Backup way to send when the live connection is down.
export async function sendMessageRest(conversationId, content) {
  const res = await api.post(`/chats/${conversationId}/messages`, { content });
  return res.data.message;
}
