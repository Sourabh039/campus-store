// Admin: dashboard, listings, users, categories (M8). Reports are in adminReportController.js.
// Every route here is behind requireAuth + isAdmin (see routes/adminRoutes.js).
const pool = require('../config/db');
const { notify } = require('../utils/notify');
const { disconnectUser } = require('../socket/io');
const { removeProductImageFiles } = require('../middleware/upload');

const PAGE_SIZE = 20;
const PRODUCT_STATUSES = ['Active', 'Reserved', 'Sold', 'Hidden', 'Expired'];

function readId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function readPage(value) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

// "%word%" with % and _ treated as normal letters
function likePattern(text) {
  return `%${String(text).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

// ---------------------------------------------------------------------------
// FR-8.2 Dashboard numbers.  GET /api/admin/stats
async function getStats(req, res, next) {
  try {
    const [[stats]] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role = 'student') AS total_users,
         (SELECT COUNT(*) FROM users WHERE role = 'student' AND is_blocked = TRUE) AS blocked_users,
         (SELECT COUNT(*) FROM products WHERE status = 'Active') AS active_listings,
         (SELECT COUNT(*) FROM products WHERE status = 'Sold') AS sold_items,
         (SELECT COUNT(*) FROM products WHERE status = 'Hidden') AS hidden_listings,
         (SELECT COUNT(*) FROM reports WHERE status = 'Open') AS open_reports,
         (SELECT COUNT(*) FROM users WHERE role = 'student' AND created_at >= NOW() - INTERVAL 7 DAY) AS new_users_week,
         (SELECT COUNT(*) FROM products WHERE created_at >= NOW() - INTERVAL 7 DAY) AS new_listings_week`
    );
    // MySQL sends COUNT(*) as a number already, but be safe.
    const result = Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, Number(v)]));
    return res.json({ stats: result });
  } catch (err) {
    return next(err);
  }
}

// ---------------------------------------------------------------------------
// FR-8.3 All listings (any status), newest first.
// GET /api/admin/products?status=Active|...|all&search=&page=1
async function listProducts(req, res, next) {
  try {
    const status = String(req.query.status || 'all');
    if (status !== 'all' && !PRODUCT_STATUSES.includes(status)) {
      return res.status(400).json({ message: `status must be all or one of: ${PRODUCT_STATUSES.join(', ')}` });
    }
    const search = String(req.query.search || '').trim();
    const page = readPage(req.query.page);

    const where = [];
    const values = [];
    if (status !== 'all') {
      where.push('p.status = ?');
      values.push(status);
    }
    if (search) {
      where.push('(p.title LIKE ? OR s.name LIKE ?)');
      values.push(likePattern(search), likePattern(search));
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM products p JOIN users s ON s.user_id = p.seller_id ${whereSql}`,
      values
    );
    const [rows] = await pool.query(
      `SELECT p.product_id, p.title, p.price, p.status, p.item_condition, p.created_at,
              c.name AS category, s.user_id AS seller_id, s.name AS seller_name, s.is_blocked AS seller_blocked,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id ORDER BY pi.sort_order LIMIT 1) AS cover_image,
              (SELECT COUNT(*) FROM reports r WHERE r.product_id = p.product_id AND r.status = 'Open') AS open_reports
       FROM products p
       JOIN users s ON s.user_id = p.seller_id
       JOIN categories c ON c.category_id = p.category_id
       ${whereSql}
       ORDER BY p.created_at DESC, p.product_id DESC
       LIMIT ? OFFSET ?`,
      [...values, PAGE_SIZE, (page - 1) * PAGE_SIZE]
    );
    const products = rows.map((r) => ({
      ...r,
      price: Number(r.price),
      seller_blocked: Boolean(r.seller_blocked),
      open_reports: Number(r.open_reports),
    }));
    return res.json({ products, total: Number(total), page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
  } catch (err) {
    return next(err);
  }
}

// FR-8.3 Hide or restore a listing.
// PATCH /api/admin/products/:id/status   Body: { status: 'Hidden' | 'Active', reason? }
async function setProductStatus(req, res, next) {
  try {
    const id = readId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid listing id' });
    const { status } = req.body || {};
    const reason = String((req.body || {}).reason || '').trim().slice(0, 200);
    if (!['Hidden', 'Active'].includes(status)) {
      return res.status(400).json({ message: 'status must be Hidden (hide) or Active (restore)' });
    }

    const [[product]] = await pool.query('SELECT product_id, title, status, seller_id FROM products WHERE product_id = ?', [id]);
    if (!product) return res.status(404).json({ message: 'Listing not found' });
    if (status === 'Hidden' && product.status === 'Hidden') return res.status(400).json({ message: 'Already hidden' });
    if (status === 'Hidden' && !reason) return res.status(400).json({ message: 'Give a reason; the seller will see it' });
    if (status === 'Active' && product.status !== 'Hidden') {
      return res.status(400).json({ message: 'Only hidden listings can be restored' });
    }

    await pool.query('UPDATE products SET status = ? WHERE product_id = ?', [status, id]);
    // FR-9.2 Tell the seller.
    if (status === 'Hidden') {
      await notify(product.seller_id, 'listing_hidden', `Your listing "${product.title}" was hidden by an admin. Reason: ${reason}.`);
    } else {
      await notify(product.seller_id, 'listing_restored', `Your listing "${product.title}" was reviewed and is visible again.`);
    }
    return res.json({ message: status === 'Hidden' ? 'Listing hidden' : 'Listing restored', status });
  } catch (err) {
    return next(err);
  }
}

// FR-8.3 Delete a listing for good.  DELETE /api/admin/products/:id?reason=...
async function deleteProduct(req, res, next) {
  try {
    const id = readId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid listing id' });
    const reason = String(req.query.reason || '').trim().slice(0, 200);
    if (!reason) return res.status(400).json({ message: 'Give a reason; the seller will see it' });

    const [[product]] = await pool.query('SELECT product_id, title, seller_id FROM products WHERE product_id = ?', [id]);
    if (!product) return res.status(404).json({ message: 'Listing not found' });
    const [images] = await pool.query('SELECT image_url FROM product_images WHERE product_id = ?', [id]);

    // Close its open reports first (deleting the listing would leave them pointing at nothing).
    await pool.query(
      "UPDATE reports SET status = 'Resolved', resolved_by = ?, action_taken = 'Listing deleted' WHERE product_id = ? AND status = 'Open'",
      [req.user.user_id, id]
    );
    await pool.query('DELETE FROM products WHERE product_id = ?', [id]); // photos, chats, wishlist go too (CASCADE)
    removeProductImageFiles(images.map((img) => img.image_url));

    await notify(product.seller_id, 'listing_removed', `Your listing "${product.title}" was deleted by an admin. Reason: ${reason}.`);
    return res.json({ message: 'Listing deleted' });
  } catch (err) {
    return next(err);
  }
}

// ---------------------------------------------------------------------------
// Users.  GET /api/admin/users?filter=all|blocked&search=&page=1
// Admins may see email (to contact a user); phone and password are never sent.
async function listUsers(req, res, next) {
  try {
    const filter = String(req.query.filter || 'all');
    if (!['all', 'blocked'].includes(filter)) return res.status(400).json({ message: 'filter must be all or blocked' });
    const search = String(req.query.search || '').trim();
    const page = readPage(req.query.page);

    const where = [];
    const values = [];
    if (filter === 'blocked') where.push('u.is_blocked = TRUE');
    if (search) {
      where.push('(u.name LIKE ? OR u.email LIKE ?)');
      values.push(likePattern(search), likePattern(search));
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, values);
    const [rows] = await pool.query(
      `SELECT u.user_id, u.name, u.email, u.department, u.year, u.role, u.is_verified,
              u.is_blocked, u.block_reason, u.created_at,
              (SELECT COUNT(*) FROM products p WHERE p.seller_id = u.user_id) AS listings,
              (SELECT COUNT(*) FROM reports r
                LEFT JOIN products p ON p.product_id = r.product_id
                WHERE r.status = 'Open' AND (r.reported_id = u.user_id OR p.seller_id = u.user_id)) AS open_reports
       FROM users u ${whereSql}
       ORDER BY u.created_at DESC, u.user_id DESC
       LIMIT ? OFFSET ?`,
      [...values, PAGE_SIZE, (page - 1) * PAGE_SIZE]
    );
    const users = rows.map((u) => ({
      ...u,
      is_verified: Boolean(u.is_verified),
      is_blocked: Boolean(u.is_blocked),
      listings: Number(u.listings),
      open_reports: Number(u.open_reports),
    }));
    return res.json({ users, total: Number(total), page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
  } catch (err) {
    return next(err);
  }
}

// FR-8.5 Block / unblock a user with a reason.
// PATCH /api/admin/users/:id/block   Body: { blocked: true|false, reason }
async function setUserBlocked(req, res, next) {
  try {
    const id = readId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid user id' });
    const blocked = (req.body || {}).blocked;
    const reason = String((req.body || {}).reason || '').trim().slice(0, 255);
    if (typeof blocked !== 'boolean') return res.status(400).json({ message: 'blocked must be true or false' });
    if (blocked && !reason) return res.status(400).json({ message: 'Give a reason; the user sees it when they try to log in' });

    const [[user]] = await pool.query('SELECT user_id, role FROM users WHERE user_id = ?', [id]);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ message: "Admins can't be blocked" });

    await pool.query('UPDATE users SET is_blocked = ?, block_reason = ? WHERE user_id = ?', [
      blocked,
      blocked ? reason : null,
      id,
    ]);
    if (blocked) {
      disconnectUser(id); // out of live chat straight away; the API already refuses their token
    } else {
      await notify(id, 'account_unblocked', 'Your account was unblocked. Welcome back to Campus Store!');
    }
    return res.json({ message: blocked ? 'User blocked' : 'User unblocked' });
  } catch (err) {
    return next(err);
  }
}

// ---------------------------------------------------------------------------
// FR-8.6 Categories (including disabled ones).  GET /api/admin/categories
async function listCategories(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT c.category_id, c.name, c.icon, c.is_active,
              (SELECT COUNT(*) FROM products p WHERE p.category_id = c.category_id) AS listings
       FROM categories c ORDER BY c.name`
    );
    const categories = rows.map((c) => ({ ...c, is_active: Boolean(c.is_active), listings: Number(c.listings) }));
    return res.json({ categories });
  } catch (err) {
    return next(err);
  }
}

function readCategory(body = {}) {
  const name = String(body.name || '').trim();
  const icon = String(body.icon || '').trim();
  if (!name || name.length > 60) return { error: 'Name is required (up to 60 characters)' };
  if (icon.length > 60) return { error: 'Icon name must be 60 characters or less' };
  return { name, icon: icon || null };
}

// POST /api/admin/categories   Body: { name, icon? }
async function createCategory(req, res, next) {
  try {
    const c = readCategory(req.body);
    if (c.error) return res.status(400).json({ message: c.error });
    const [result] = await pool.query('INSERT INTO categories (name, icon) VALUES (?, ?)', [c.name, c.icon]);
    return res.status(201).json({ message: 'Category added', category_id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A category with this name already exists' });
    return next(err);
  }
}

// PUT /api/admin/categories/:id   Body: { name, icon?, is_active }
// Disabling hides it from the Sell form; existing listings keep it.
async function updateCategory(req, res, next) {
  try {
    const id = readId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid category id' });
    const c = readCategory(req.body);
    if (c.error) return res.status(400).json({ message: c.error });
    const isActive = (req.body || {}).is_active;
    if (typeof isActive !== 'boolean') return res.status(400).json({ message: 'is_active must be true or false' });

    const [result] = await pool.query('UPDATE categories SET name = ?, icon = ?, is_active = ? WHERE category_id = ?', [
      c.name,
      c.icon,
      isActive,
      id,
    ]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Category not found' });
    return res.json({ message: 'Category saved' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A category with this name already exists' });
    return next(err);
  }
}

module.exports = {
  getStats,
  listProducts,
  setProductStatus,
  deleteProduct,
  listUsers,
  setUserBlocked,
  listCategories,
  createCategory,
  updateCategory,
};
