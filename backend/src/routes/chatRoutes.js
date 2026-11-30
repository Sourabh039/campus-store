// Chat routes: /api/chats  (all need a logged-in user)
const express = require('express');
const { startChat, listChats, getMessages, sendMessage } = require('../controllers/chatController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, listChats); // FR-6.3 my chats (?filter=all|buying|selling)
router.post('/', requireAuth, startChat); // FR-6.1 start / open a chat about a listing
router.get('/:id/messages', requireAuth, getMessages); // messages of one chat (marks them read)
router.post('/:id/messages', requireAuth, sendMessage); // FR-6.2 send a message

module.exports = router;
