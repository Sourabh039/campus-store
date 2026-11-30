// Wishlist controller: saving listings for later (M5).
const pool = require('../config/db');

// Checks the product id in the URL. Returns the number, or null if it is not valid.
function readProductId(text) {
  const id = Number(text);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// FR-5.2 My saved listings, newest saved first, with their CURRENT status
// (so the user can see if something was reserved or sold meanwhile).
// GET /api/wishlist
// Listings hidden by an admin, or from blocked sellers, are left out.
async function listWishlist(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT p.product_id, p.title, p.price, p.item_condition, p.is_negotiable, p.status, p.created_at,
              c.name AS category, w.saved_at,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id
                ORDER BY pi.sort_order LIMIT 1) AS cover_image
       FROM wishlist w
       JOIN products p ON p.product_id = w.product_id
       JOIN categories c ON c.category_id = p.category_id
       JOIN users u ON u.user_id = p.seller_id
       WHERE w.user_id = ? AND p.status <> 'Hidden' AND u.is_blocked = FALSE
       ORDER BY w.saved_at DESC, w.wishlist_id DESC`,
      [req.user.user_id]
    );

    const products = rows.map((row) => ({
      ...row,
      price: Number(row.price),
      is_negotiable: Boolean(row.is_negotiable),
    }));
    return res.json({ products });
  } catch (err) {
    return next(err);
  }
}

// FR-5.1 Save a listing.
// POST /api/wishlist/:productId
async function addToWishlist(req, res, next) {
  try {
    const productId = readProductId(req.params.productId);
    if (!productId) return res.status(400).json({ message: 'Invalid listing id' });

    const [rows] = await pool.query(
      `SELECT p.seller_id, p.status, u.is_blocked
       FROM products p JOIN users u ON u.user_id = p.seller_id
       WHERE p.product_id = ?`,
      [productId]
    );
    const product = rows[0];
    if (!product || product.status === 'Hidden' || product.is_blocked) {
      return res.status(404).json({ message: 'This listing is not available' });
    }
    if (product.seller_id === req.user.user_id) {
      return res.status(400).json({ message: "You can't save your own listing" });
    }

    // INSERT IGNORE: saving something that is already saved is not an error
    // (the UNIQUE key on user_id + product_id stops duplicates).
    await pool.query('INSERT IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)', [
      req.user.user_id,
      productId,
    ]);
    return res.status(201).json({ message: 'Saved to your wishlist', product_id: productId });
  } catch (err) {
    return next(err);
  }
}

// FR-5.1 Remove a listing from the wishlist.
// DELETE /api/wishlist/:productId
async function removeFromWishlist(req, res, next) {
  try {
    const productId = readProductId(req.params.productId);
    if (!productId) return res.status(400).json({ message: 'Invalid listing id' });

    // Removing something that is not saved is not an error either.
    await pool.query('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?', [req.user.user_id, productId]);
    return res.json({ message: 'Removed from your wishlist', product_id: productId });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listWishlist, addToWishlist, removeFromWishlist };
