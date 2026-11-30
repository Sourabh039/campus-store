// Phone push notifications (FR-6.5) through Expo's free push service.
//
// The app sends us its "Expo push token" after login (saved in users.push_token).
// To notify someone we POST to Expo, and Expo delivers it via Google (Android) / Apple (iOS).
// We only push when the person is NOT in the app right now (no live socket connection):
// inside the app they already see the message / badge live.
//
// Sending never throws: a failed push must never break sending a chat message.
const pool = require('../config/db');
const { isOnline } = require('../socket/io');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TOKEN_PATTERN = /^Expo(nent)?PushToken\[[^\]]+\]$/;

function shorten(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

// Sends one push to one user, if they have a token. `data.url` = the screen to open on tap.
async function sendPush(userId, title, body, data = {}) {
  try {
    const [[user]] = await pool.query('SELECT push_token FROM users WHERE user_id = ? AND is_blocked = FALSE', [userId]);
    const token = user && user.push_token;
    if (!token || !TOKEN_PATTERN.test(token)) return;

    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        to: token,
        title: shorten(title, 80),
        body: shorten(body, 150),
        data,
        sound: 'default',
        channelId: 'default', // the Android channel the app creates
      }),
      signal: AbortSignal.timeout(10000), // give up after 10 s
    });
    const result = await res.json();
    const ticket = Array.isArray(result.data) ? result.data[0] : result.data;

    // The phone uninstalled the app / turned off notifications: forget the token.
    if (ticket && ticket.status === 'error' && ticket.details && ticket.details.error === 'DeviceNotRegistered') {
      await pool.query('UPDATE users SET push_token = NULL WHERE user_id = ? AND push_token = ?', [userId, token]);
    } else if (ticket && ticket.status === 'error') {
      console.error(`Push to user ${userId} failed: ${ticket.message}`);
    } else {
      console.log(`Push sent to user ${userId}: "${shorten(title, 30)}"`);
    }
  } catch (err) {
    console.error(`Push to user ${userId} failed: ${err.message}`);
  }
}

// FR-6.5 A new chat message for someone who is not in the app.
function pushChatMessage(message, senderName, receiverId) {
  if (isOnline(receiverId)) return; // they see it live
  sendPush(receiverId, senderName, message.content, { url: `/chat/${message.conversation_id}` });
}

// An in-app notification (listing hidden, report reviewed, ...) for someone not in the app.
function pushNotification(userId, text) {
  if (isOnline(userId)) return;
  sendPush(userId, 'Campus Store', text, { url: '/notifications' });
}

module.exports = { sendPush, pushChatMessage, pushNotification, TOKEN_PATTERN };
