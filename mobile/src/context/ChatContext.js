// ChatContext: the ONE live connection (Socket.IO) to the server, for the whole app.
// It connects when someone logs in and disconnects on logout.
//
// Any screen can do:
//   const { connected, unreadTotal, sendMessage, markRead } = useChat();
//   useChatEvent('message:new', ({ message }) => { ... });   // react to live events
//
// Live events from the server (see backend/src/socket/index.js):
//   'message:new' { message }        'chat:read' { conversation_id }
//   'presence'    { user_id, online } 'notification:new' { notification }
//
// It also keeps the two "unread" numbers: chat messages (Chats tab) and
// notifications (Profile tab), because both change through this live connection.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import { registerForPushNotifications } from '../services/push';
import { API_URL } from '../config';
import { useAuth } from './AuthContext';
import { getToken } from '../services/tokenStorage';
import { getChats, sendMessageRest } from '../services/chats';
import { getNotifications } from '../services/notifications';

const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const { user } = useAuth();
  const userId = user ? user.user_id : null;
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0); // the number on the Chats tab
  const [unreadNotifications, setUnreadNotifications] = useState(0); // the number on the Profile tab
  const openChatRef = useRef(null); // the chat that is open on screen right now

  // Ask the server how many unread messages I have.
  const refreshUnread = useCallback(async () => {
    try {
      const data = await getChats('all');
      setUnreadTotal(data.total_unread);
    } catch {
      // No connection: keep the old number.
    }
  }, []);

  // Ask the server how many unread notifications I have.
  const refreshNotifications = useCallback(async () => {
    try {
      const data = await getNotifications();
      setUnreadNotifications(data.unread);
    } catch {
      // No connection: keep the old number.
    }
  }, []);

  // Connect when a user logs in; disconnect when they log out.
  useEffect(() => {
    if (!userId) {
      setUnreadTotal(0);
      setUnreadNotifications(0);
      return undefined;
    }
    let s = null;
    let cancelled = false;

    (async () => {
      const token = await getToken();
      if (cancelled || !token) return;
      // 'websocket' = connect directly (works best on phones).
      // The client reconnects by itself if the Wi-Fi drops.
      s = io(API_URL, { auth: { token }, transports: ['websocket'] });
      s.on('connect', () => {
        setConnected(true);
        refreshUnread(); // back online: count anything that arrived meanwhile (NFR-10)
        refreshNotifications();
      });
      s.on('notification:new', () => setUnreadNotifications((n) => n + 1));
      s.on('disconnect', () => setConnected(false));
      s.on('message:new', ({ message }) => {
        // A new message from the other person, in a chat that is NOT open: +1 on the tab.
        if (!message.is_mine && message.conversation_id !== openChatRef.current) {
          setUnreadTotal((n) => n + 1);
        }
      });
      setSocket(s);

      // FR-6.5 Phone push notifications for when the app is closed (does nothing in Expo Go).
      registerForPushNotifications();
    })();

    // App goes to the background -> close the live connection, so the server knows
    // we're "away" and sends phone pushes instead. Back in the app -> reconnect
    // (the 'connect' handler above then refreshes the badges).
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (!s) return;
      if (state === 'background') s.disconnect();
      else if (state === 'active' && !s.connected) s.connect();
    });

    return () => {
      cancelled = true;
      appStateSub.remove();
      if (s) s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [userId, refreshUnread, refreshNotifications]);

  // FR-6.2 Send a message. Live over the socket (the flowchart's "Send via Socket.IO");
  // if the live connection is down, over the normal API instead.
  // Returns the saved message, or throws an Error with a readable message.
  const sendMessage = useCallback(
    async (conversationId, content) => {
      if (!socket || !socket.connected) {
        return sendMessageRest(conversationId, content);
      }
      let reply;
      try {
        reply = await socket.timeout(8000).emitWithAck('message:send', { conversation_id: conversationId, content });
      } catch {
        throw new Error('No reply from the server. Check your connection and try again.');
      }
      if (reply.error) throw new Error(reply.error);
      return reply.message;
    },
    [socket]
  );

  // Tell the server (and the other person) that I've seen this chat.
  const markRead = useCallback(
    (conversationId) => {
      if (socket && socket.connected) socket.emit('chat:read', { conversation_id: conversationId });
    },
    [socket]
  );

  // Is this person online? Calls back with true/false.
  const checkOnline = useCallback(
    async (otherUserId) => {
      if (!socket || !socket.connected) return false;
      try {
        const reply = await socket.timeout(5000).emitWithAck('presence:check', { user_id: otherUserId });
        return Boolean(reply.online);
      } catch {
        return false;
      }
    },
    [socket]
  );

  // The chat room tells us which chat is open (null when it closes).
  const setOpenChat = useCallback((conversationId) => {
    openChatRef.current = conversationId;
  }, []);

  return (
    <ChatContext.Provider
      value={{
        socket,
        connected,
        unreadTotal,
        refreshUnread,
        unreadNotifications,
        setUnreadNotifications,
        refreshNotifications,
        sendMessage,
        markRead,
        checkOnline,
        setOpenChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  return useContext(ChatContext);
}

// Run `handler` every time the server sends `event` (while the screen is open).
//   useChatEvent('message:new', ({ message }) => { ... })
// Also works for 'connect' (the live connection came back).
export function useChatEvent(event, handler) {
  const { socket } = useChat();
  const handlerRef = useRef(handler);
  handlerRef.current = handler; // always call the newest version of the handler

  useEffect(() => {
    if (!socket) return undefined;
    const listener = (data) => handlerRef.current(data);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [socket, event]);
}
