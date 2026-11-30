// Wishlist routes: /api/wishlist  (all need a logged-in user)
const express = require('express');
const { listWishlist, addToWishlist, removeFromWishlist } = require('../controllers/wishlistController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, listWishlist); // FR-5.2
router.post('/:productId', requireAuth, addToWishlist); // FR-5.1 save
router.delete('/:productId', requireAuth, removeFromWishlist); // FR-5.1 remove

module.exports = router;
