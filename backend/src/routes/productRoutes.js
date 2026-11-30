// Product routes: /api/products
// Each route runs left to right: requireAuth (logged in?) -> upload (save photos) -> controller.
const express = require('express');
const {
  createProduct,
  listProducts,
  getProduct,
  updateStatus,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { requireAuth } = require('../middleware/auth');
const { uploadProductImages } = require('../middleware/upload');

const router = express.Router();

router.get('/', requireAuth, listProducts); // FR-4.1, 4.2, 4.3
router.post('/', requireAuth, uploadProductImages, createProduct); // FR-3.1
router.get('/:id', requireAuth, getProduct); // FR-4.4  (":id" = any listing number)
router.put('/:id', requireAuth, uploadProductImages, updateProduct); // FR-3.2 edit (seller only)
router.delete('/:id', requireAuth, deleteProduct); // FR-3.2 delete (seller only)
router.patch('/:id/status', requireAuth, updateStatus); // FR-3.3 (seller only)

module.exports = router;
