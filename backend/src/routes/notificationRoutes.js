// Notification routes: /api/notifications
const express = require('express');
const { listNotifications, markAllRead } = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, listNotifications); // FR-9.1 my notifications
router.patch('/read', requireAuth, markAllRead); // mark them all as read

module.exports = router;
