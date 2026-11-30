// User controller: the code for /api/users/... requests.
const pool = require('../config/db');
const { storeImage, deleteImages, discardUploads } = require('../utils/storage');
const { TOKEN_PATTERN } = require('../utils/push');

const PHONE_PATTERN = /^[0-9]{10}$/; // same rule as Register

// The logged-in user's OWN profile (email + phone are fine here: it's their own).
async function loadOwnProfile(userId) {
  const [[user]] = await pool.query(
    `SELECT user_id, name, email, phone, department, year, hostel, profile_image, role
     FROM users WHERE user_id = ?`,
    [userId]
  );
  return user;
}

// FR-2.1 Edit my profile.
// PUT /api/users/me   Body: { name, phone, department, year, hostel }
async function updateMe(req, res, next) {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const department = String(body.department || '').trim();
    const hostel = String(body.hostel || '').trim();
    const year = Number(body.year);

    // NFR-5: check everything on the server (same rules as Register).
    if (!name || !phone || !department || !body.year) {
      return res.status(400).json({ message: 'Name, phone, department and year are required' });
    }
    if (name.length > 100) return res.status(400).json({ message: 'Name must be 100 characters or less' });
    if (!PHONE_PATTERN.test(phone)) return res.status(400).json({ message: 'Phone number must be 10 digits' });
    if (department.length > 100) return res.status(400).json({ message: 'Department must be 100 characters or less' });
    if (hostel.length > 100) return res.status(400).json({ message: 'Hostel must be 100 characters or less' });
    if (!Number.isInteger(year) || year < 1 || year > 4) {
      return res.status(400).json({ message: 'Year must be a number from 1 to 4' });
    }

    await pool.query('UPDATE users SET name = ?, phone = ?, department = ?, year = ?, hostel = ? WHERE user_id = ?', [
      name,
      phone,
      department,
      year,
      hostel || null,
      req.user.user_id,
    ]);
    return res.json({ message: 'Profile saved', user: await loadOwnProfile(req.user.user_id) });
  } catch (err) {
    return next(err);
  }
}

// FR-2.1 Change my profile photo.  POST /api/users/me/photo  (multipart, field "photo")
async function uploadMyPhoto(req, res, next) {
  let url = null;
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a photo first' });
    const old = req.user.profile_image;
    url = await storeImage(req.file, 'profiles'); // Cloudinary, or uploads/ on the laptop
    await pool.query('UPDATE users SET profile_image = ? WHERE user_id = ?', [url, req.user.user_id]);
    deleteImages([old]); // the old photo is no longer needed
    return res.json({ message: 'Photo updated', user: await loadOwnProfile(req.user.user_id) });
  } catch (err) {
    if (url) deleteImages([url]);
    else discardUploads([req.file]);
    return next(err);
  }
}

// Remove my profile photo (back to initials).  DELETE /api/users/me/photo
async function removeMyPhoto(req, res, next) {
  try {
    await pool.query('UPDATE users SET profile_image = NULL WHERE user_id = ?', [req.user.user_id]);
    deleteImages([req.user.profile_image]);
    return res.json({ message: 'Photo removed', user: await loadOwnProfile(req.user.user_id) });
  } catch (err) {
    return next(err);
  }
}

// FR-6.5 Save this phone's Expo push token (sent by the app after login).
// PUT /api/users/me/push-token   Body: { token: "ExponentPushToken[...]" }
async function savePushToken(req, res, next) {
  try {
    const token = String((req.body || {}).token || '').trim();
    if (!TOKEN_PATTERN.test(token) || token.length > 255) {
      return res.status(400).json({ message: 'Invalid push token' });
    }
    // One phone = one account: if someone else logged in on this phone before, take it off them.
    await pool.query('UPDATE users SET push_token = NULL WHERE push_token = ? AND user_id <> ?', [token, req.user.user_id]);
    await pool.query('UPDATE users SET push_token = ? WHERE user_id = ?', [token, req.user.user_id]);
    return res.json({ message: 'Push notifications on' });
  } catch (err) {
    return next(err);
  }
}

// Logging out: stop pushes to this phone.  DELETE /api/users/me/push-token
async function clearPushToken(req, res, next) {
  try {
    await pool.query('UPDATE users SET push_token = NULL WHERE user_id = ?', [req.user.user_id]);
    return res.json({ message: 'Push notifications off' });
  } catch (err) {
    return next(err);
  }
}

// FR-2.3 Someone's PUBLIC profile: name, department, year, hostel, photo, their listings.
// NFR-7: never their email or phone.
// GET /api/users/:id
async function publicProfile(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'Invalid user id' });

    const [[user]] = await pool.query(
      `SELECT user_id, name, department, year, hostel, profile_image, created_at
       FROM users WHERE user_id = ? AND is_verified = TRUE AND is_blocked = FALSE`,
      [id]
    );
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Their listings that buyers can see (same shape as the Home feed, for ProductCard).
    const [rows] = await pool.query(
      `SELECT p.product_id, p.title, p.price, p.item_condition, p.is_negotiable, p.status, p.created_at,
              c.name AS category, p.seller_id,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id ORDER BY pi.sort_order LIMIT 1) AS cover_image
       FROM products p JOIN categories c ON c.category_id = p.category_id
       WHERE p.seller_id = ? AND p.status IN ('Active', 'Reserved')
       ORDER BY p.created_at DESC, p.product_id DESC
       LIMIT 50`,
      [id]
    );
    const [[{ sold }]] = await pool.query("SELECT COUNT(*) AS sold FROM products WHERE seller_id = ? AND status = 'Sold'", [id]);

    return res.json({
      user: { ...user, member_since: user.created_at, created_at: undefined },
      is_me: id === req.user.user_id,
      stats: { listings: rows.length, sold: Number(sold) },
      products: rows.map((r) => ({ ...r, price: Number(r.price), is_negotiable: Boolean(r.is_negotiable) })),
    });
  } catch (err) {
    return next(err);
  }
}

// FR-2.2 The logged-in user's own listings (every status), for Profile > My listings.
// GET /api/users/me/products
// Each listing comes with its cover photo and how many chats it has.
async function myProducts(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT p.product_id, p.title, p.price, p.status, p.is_negotiable, p.created_at, p.updated_at,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id
                ORDER BY pi.sort_order LIMIT 1) AS cover_image,
              (SELECT COUNT(*) FROM conversations cv
                WHERE cv.product_id = p.product_id) AS chat_count
       FROM products p
       WHERE p.seller_id = ?
       ORDER BY p.created_at DESC, p.product_id DESC`,
      [req.user.user_id]
    );

    const products = rows.map((row) => ({
      ...row,
      price: Number(row.price), // MySQL sends DECIMAL as text
      is_negotiable: Boolean(row.is_negotiable),
      chat_count: Number(row.chat_count),
    }));

    // How many in each status, for the tab labels ("Active (2)").
    const counts = { Active: 0, Reserved: 0, Sold: 0, Hidden: 0, Expired: 0 };
    for (const p of products) counts[p.status] += 1;

    return res.json({ products, counts });
  } catch (err) {
    return next(err);
  }
}

// FR-6.4 Block a user: after this, neither of you can send new messages to the other.
// POST /api/users/:id/block
async function blockUser(req, res, next) {
  try {
    const otherId = Number(req.params.id);
    if (!Number.isInteger(otherId) || otherId <= 0) return res.status(400).json({ message: 'Invalid user id' });
    if (otherId === req.user.user_id) return res.status(400).json({ message: "You can't block yourself" });
    const [rows] = await pool.query('SELECT user_id FROM users WHERE user_id = ?', [otherId]);
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });

    // INSERT IGNORE: blocking twice is not an error (the UNIQUE key stops a duplicate row).
    await pool.query('INSERT IGNORE INTO blocked_users (blocker_id, blocked_id) VALUES (?, ?)', [
      req.user.user_id,
      otherId,
    ]);
    return res.status(201).json({ message: 'User blocked' });
  } catch (err) {
    return next(err);
  }
}

// Unblock a user I blocked. DELETE /api/users/:id/block
async function unblockUser(req, res, next) {
  try {
    const otherId = Number(req.params.id);
    if (!Number.isInteger(otherId) || otherId <= 0) return res.status(400).json({ message: 'Invalid user id' });
    await pool.query('DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?', [req.user.user_id, otherId]);
    return res.json({ message: 'User unblocked' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  myProducts,
  updateMe,
  uploadMyPhoto,
  removeMyPhoto,
  savePushToken,
  clearPushToken,
  publicProfile,
  blockUser,
  unblockUser,
};
