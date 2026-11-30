// Real-time chat with Socket.IO (FR-6.2, NFR-2).
// The phone keeps one live connection open while the app is running.
//
// Events the PHONE sends:
//   'message:send'   { conversation_id, content }  -> reply (ack): { message } or { error }
//   'chat:read'      { conversation_id }           -> "I have seen the messages"
//   'presence:check' { user_id }                   -> reply (ack): { online }
//
// Events the SERVER sends:
//   'message:new'  { message }                   a new message in one of your chats
//   'chat:read'    { conversation_id }           the other person has seen your messages
//   'presence'     { user_id, online }           someone came online / went offline
//
// Messages are always saved in MySQL first (saveMessage), so a user who is
// offline gets them when they open the app again (NFR-10).
const { Server } = require('socket.io');
const { userFromToken } = require('../middleware/auth');
const { saveMessage, markRead, findMyConversation } = require('../controllers/chatController');
const { setIO, userRoom, emitToUser, isOnline, addConnection, removeConnection } = require('./io');
const { pushChatMessage } = require('../utils/push');

function initSocket(httpServer) {
  const io = new Server(httpServer, { cors: { origin: '*' } });
  setIO(io);

  // 1. Check the login token before the connection is accepted (same check as the REST API).
  io.use(async (socket, next) => {
    try {
      const result = await userFromToken((socket.handshake.auth || {}).token);
      if (!result.user) return next(new Error(result.message));
      socket.user = result.user;
      return next();
    } catch {
      return next(new Error('Server error'));
    }
  });

  io.on('connection', (socket) => {
    const me = socket.user.user_id;
    socket.join(userRoom(me));
    if (addConnection(me)) io.emit('presence', { user_id: me, online: true });

    // A small helper: only call the reply function if the phone asked for one.
    const reply = (ack, data) => {
      if (typeof ack === 'function') ack(data);
    };

    // 2. Send a message: save it, then push it to both people.
    socket.on('message:send', async (data, ack) => {
      try {
        const { conversation_id: convId, content } = data || {};
        const result = await saveMessage(convId, socket.user, content);
        if (result.status) return reply(ack, { error: result.message });

        // To the receiver's phone(s), instantly if they are online...
        emitToUser(result.receiverId, 'message:new', { message: { ...result.saved, is_mine: false } });
        // ...or as a phone push notification if they are not in the app (FR-6.5).
        pushChatMessage(result.saved, socket.user.name, result.receiverId);
        // To my OTHER phones/tabs (not this one, it gets the ack below).
        socket.to(userRoom(me)).emit('message:new', { message: { ...result.saved, is_mine: true } });
        return reply(ack, { message: { ...result.saved, is_mine: true } });
      } catch (err) {
        console.error(err);
        return reply(ack, { error: 'Message not sent. Please try again.' });
      }
    });

    // 3. "I have the chat open and saw the new messages."
    socket.on('chat:read', async (data) => {
      try {
        const found = await findMyConversation((data || {}).conversation_id, socket.user);
        if (found.conversation) await markRead(found.conversation, me);
      } catch (err) {
        console.error(err);
      }
    });

    // 4. Is this person online right now? (the "Online" line in the chat header)
    socket.on('presence:check', (data, ack) => {
      reply(ack, { online: isOnline(Number((data || {}).user_id)) });
    });

    socket.on('disconnect', () => {
      if (removeConnection(me)) io.emit('presence', { user_id: me, online: false });
    });
  });

  return io;
}

module.exports = { initSocket };
