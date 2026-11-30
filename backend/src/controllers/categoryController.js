// Category controller: the list of categories (Books, Electronics, ...).
// The app uses it for the chips on Home and the category picker on Post a listing.
const pool = require('../config/db');

// GET /api/categories
// Only active categories (an admin can switch one off later, FR-8.6).
async function listCategories(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT category_id, name, icon FROM categories WHERE is_active = TRUE ORDER BY category_id'
    );
    return res.json({ categories: rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listCategories };
