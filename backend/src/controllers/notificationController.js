// Notification controller (M9).
// FR-9.1 Each user's notifications, newest first, with read / unread.
// Notifications are created by utils/notify.js (e.g. when a listing is hidden, FR-9.2).
const pool = require('../config/db');

const LIMIT = 50;

// GET /api/notifications  ->  { notifications, unread }
async function listNotifications(req, res, next) {
  try {
    const me = req.user.user_id;
    const [rows] = await pool.query(
      `SELECT notification_id, type, message, is_read, created_at FROM notifications
       WHERE user_id = ? ORDER BY created_at DESC, notification_id DESC LIMIT ?`,
      [me, LIMIT]
    );
    const [[{ unread }]] = await pool.query(
      'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = FALSE',
      [me]
    );
    return res.json({
      notifications: rows.map((n) => ({ ...n, is_read: Boolean(n.is_read) })),
      unread: Number(unread),
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/notifications/read   ->  marks ALL my notifications as read
async function markAllRead(req, res, next) {
  try {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE', [
      req.user.user_id,
    ]);
    return res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listNotifications, markAllRead };
