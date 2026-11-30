// Category routes: /api/categories
const express = require('express');
const { listCategories } = require('../controllers/categoryController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, listCategories); // logged-in users only (no guest access)

module.exports = router;
