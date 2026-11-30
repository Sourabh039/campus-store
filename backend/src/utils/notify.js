// Creates an in-app notification (FR-9.1) and pushes it live to the user's phone.
//   await notify(userId, 'listing_hidden', 'Your listing "Lamp" was hidden ...');
// `db` can be a transaction connection, so the notification is saved together with the change.
const pool = require('../config/db');
const { emitToUser } = require('../socket/io');
const { pushNotification } = require('./push');

// The notifications.message column is VARCHAR(255).
const MAX_LENGTH = 255;

async function notify(userId, type, message, db = pool) {
  const text = message.length > MAX_LENGTH ? `${message.slice(0, MAX_LENGTH - 1)}…` : message;
  const [result] = await db.query('INSERT INTO notifications (user_id, type, message) VALUES (?, ?, ?)', [
    userId,
    type,
    text,
  ]);
  const notification = {
    notification_id: result.insertId,
    type,
    message: text,
    is_read: false,
    created_at: new Date(),
  };
  // Live: the phone updates its badge straight away (if the app is open).
  emitToUser(userId, 'notification:new', { notification });
  // Not in the app right now: a phone push instead (FR-6.5).
  pushNotification(userId, text);
  return notification;
}

module.exports = { notify };
