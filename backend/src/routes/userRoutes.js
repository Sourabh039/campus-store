// User routes: /api/users
// The "/me..." routes must come BEFORE "/:id", otherwise "me" would be read as an id.
const express = require('express');
const {
  myProducts,
  updateMe,
  uploadMyPhoto,
  removeMyPhoto,
  savePushToken,
  clearPushToken,
  publicProfile,
  blockUser,
  unblockUser,
} = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');
const { uploadProfilePhoto } = require('../middleware/upload');

const router = express.Router();

router.get('/me/products', requireAuth, myProducts); // FR-2.2 my listings
router.put('/me', requireAuth, updateMe); // FR-2.1 edit my profile
router.post('/me/photo', requireAuth, uploadProfilePhoto, uploadMyPhoto); // FR-2.1 change photo
router.delete('/me/photo', requireAuth, removeMyPhoto); // remove photo
router.put('/me/push-token', requireAuth, savePushToken); // FR-6.5 this phone's push token
router.delete('/me/push-token', requireAuth, clearPushToken); // logout: no more pushes

router.get('/:id', requireAuth, publicProfile); // FR-2.3 someone's public profile
router.post('/:id/block', requireAuth, blockUser); // FR-6.4 block a user
router.delete('/:id/block', requireAuth, unblockUser); // unblock

module.exports = router;
