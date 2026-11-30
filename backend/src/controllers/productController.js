// Product controller: the code for each /api/products/... request.
const pool = require('../config/db');
const { storeImages, deleteImages, discardUploads } = require('../utils/storage');

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];
const MAX_PRICE = 9999999; // fits DECIMAL(10,2) with room to spare
const MAX_PHOTOS = 5;

// Reads and checks the text fields of a listing form (used by create AND edit).
// Returns { error } or { values }. Form fields always arrive as text, so we convert them.
async function readListingFields(body = {}) {
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const price = Number(body.price);
  const categoryId = Number(body.category_id);
  const condition = String(body.item_condition || '').trim();
  const isNegotiable = body.is_negotiable === 'true' || body.is_negotiable === '1';

  // NFR-5: check every field on the server.
  if (!title) return { error: 'Title is required' };
  if (title.length > 120) return { error: 'Title must be 120 characters or less' };
  if (description.length > 2000) return { error: 'Description must be 2000 characters or less' };
  if (body.price === undefined || body.price === '' || !Number.isFinite(price) || price < 0) {
    return { error: 'Price must be a number, 0 or more' };
  }
  if (price > MAX_PRICE) return { error: 'Price is too high' };
  if (!CONDITIONS.includes(condition)) {
    return { error: `Condition must be one of: ${CONDITIONS.join(', ')}` };
  }

  // The category must exist and be switched on.
  const [cats] = await pool.query(
    'SELECT category_id, name FROM categories WHERE category_id = ? AND is_active = TRUE',
    [categoryId]
  );
  if (cats.length === 0) return { error: 'Please choose a valid category' };

  return {
    values: { title, description, price, categoryId, categoryName: cats[0].name, condition, isNegotiable },
  };
}

// Finds a listing and checks that the logged-in user is its seller.
// Returns { product } or { status, message } for the error reply.
async function findOwnProduct(productIdText, user) {
  const productId = Number(productIdText);
  if (!Number.isInteger(productId) || productId < 1) {
    return { status: 400, message: 'Invalid listing id' };
  }
  const [rows] = await pool.query('SELECT * FROM products WHERE product_id = ?', [productId]);
  if (rows.length === 0) return { status: 404, message: 'This listing is not available' };
  if (rows[0].seller_id !== user.user_id) {
    return { status: 403, message: 'You can only change your own listings' };
  }
  return { product: rows[0] };
}

// FR-3.1 Create a listing (with FR-3.4 negotiable).
// POST /api/products   (logged in, multipart/form-data)
// Fields: title, description, price, category_id, item_condition, is_negotiable
// Files:  images (1-5 photos)
async function createProduct(req, res, next) {
  const files = req.files || [];

  // Any "return" with an error below must also delete the photos multer saved.
  const fail = (status, message) => {
    discardUploads(files);
    return res.status(status).json({ message });
  };

  let connection;
  let urls = null; // the stored photo links, once uploaded
  try {
    // 1. Check every field.
    const { error, values } = await readListingFields(req.body);
    if (error) return fail(400, error);
    if (files.length === 0) return fail(400, 'Please add at least 1 photo');
    const { title, description, price, categoryId, categoryName, condition, isNegotiable } = values;

    // 2. Store the photos (Cloudinary, or uploads/ on the laptop). See utils/storage.js.
    urls = await storeImages(files, 'products');

    // 3. Save the product AND its photo links together (a "transaction"):
    //    if anything fails half way, nothing is saved.
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO products (seller_id, category_id, title, description, price, item_condition, is_negotiable)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.user_id, categoryId, title, description || null, price.toFixed(2), condition, isNegotiable]
    );
    const productId = result.insertId;

    // The database stores only the photo's link (not the photo itself).
    const images = urls.map((url, index) => ({
      image_url: url,
      sort_order: index, // first photo = cover photo
    }));
    for (const img of images) {
      await connection.query(
        'INSERT INTO product_images (product_id, image_url, sort_order) VALUES (?, ?, ?)',
        [productId, img.image_url, img.sort_order]
      );
    }

    await connection.commit();

    return res.status(201).json({
      message: 'Listing posted',
      product: {
        product_id: productId,
        title,
        description,
        price: price.toFixed(2),
        category_id: categoryId,
        category: categoryName,
        item_condition: condition,
        is_negotiable: isNegotiable,
        status: 'Active',
        images,
      },
    });
  } catch (err) {
    if (connection) await connection.rollback();
    // Nothing was saved: remove the photos again (stored ones, or multer's copies).
    if (urls) deleteImages(urls);
    else discardUploads(files);
    return next(err);
  } finally {
    if (connection) connection.release(); // give the connection back to the pool
  }
}

// The only sort orders allowed. The user picks a NAME; the SQL comes from
// this fixed list, so nobody can sneak their own SQL in through "sort".
const SORTS = {
  newest: 'p.created_at DESC, p.product_id DESC',
  price_asc: 'p.price ASC, p.product_id DESC',
  price_desc: 'p.price DESC, p.product_id DESC',
};
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

// Makes a search word safe for LIKE: %, _ and \ would otherwise act as wildcards.
function escapeLike(word) {
  return word.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

// FR-4.1 Home feed, FR-4.2 keyword search, FR-4.3 filters + sort.
// GET /api/products?search=&category=&min_price=&max_price=&condition=&sort=&page=&limit=
// Every query value is optional. Only Active listings are shown.
async function listProducts(req, res, next) {
  try {
    const q = req.query;

    // 1. Read and check the options (NFR-5).
    const search = String(q.search || '').trim().slice(0, 100);
    const sort = q.sort ? String(q.sort) : 'newest';
    const page = q.page ? Number(q.page) : 1;
    const limit = q.limit ? Number(q.limit) : DEFAULT_LIMIT;
    const categoryId = q.category ? Number(q.category) : null;
    const minPrice = q.min_price ? Number(q.min_price) : null;
    const maxPrice = q.max_price ? Number(q.max_price) : null;
    const condition = q.condition ? String(q.condition) : null;

    if (!SORTS[sort]) {
      return res.status(400).json({ message: 'sort must be newest, price_asc or price_desc' });
    }
    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ message: 'page must be 1 or more' });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      return res.status(400).json({ message: `limit must be from 1 to ${MAX_LIMIT}` });
    }
    if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) {
      return res.status(400).json({ message: 'category must be a category id' });
    }
    if ((minPrice !== null && !(minPrice >= 0)) || (maxPrice !== null && !(maxPrice >= 0))) {
      return res.status(400).json({ message: 'Prices must be numbers, 0 or more' });
    }
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      return res.status(400).json({ message: 'min_price cannot be more than max_price' });
    }
    if (condition !== null && !CONDITIONS.includes(condition)) {
      return res.status(400).json({ message: `condition must be one of: ${CONDITIONS.join(', ')}` });
    }

    // 2. Build the WHERE part. Each condition adds "?" placeholders + values,
    //    so the SQL never contains the user's text directly (parameterised).
    const where = ["p.status = 'Active'", 'u.is_blocked = FALSE'];
    const values = [];

    if (search) {
      // Every word must appear in the title or description ("maths book").
      for (const word of search.split(/\s+/).slice(0, 5)) {
        where.push('(p.title LIKE ? OR p.description LIKE ?)');
        const pattern = `%${escapeLike(word)}%`;
        values.push(pattern, pattern);
      }
    }
    if (categoryId !== null) {
      where.push('p.category_id = ?');
      values.push(categoryId);
    }
    if (minPrice !== null) {
      where.push('p.price >= ?');
      values.push(minPrice);
    }
    if (maxPrice !== null) {
      where.push('p.price <= ?');
      values.push(maxPrice);
    }
    if (condition !== null) {
      where.push('p.item_condition = ?');
      values.push(condition);
    }

    // 3. Ask for ONE more than the page size: if it comes back,
    //    there is another page (hasMore) for infinite scroll.
    const offset = (page - 1) * limit;
    const [rows] = await pool.query(
      `SELECT p.product_id, p.title, p.price, p.item_condition, p.is_negotiable, p.created_at,
              c.category_id, c.name AS category,
              u.user_id AS seller_id, u.name AS seller_name,
              (SELECT pi.image_url FROM product_images pi
                WHERE pi.product_id = p.product_id
                ORDER BY pi.sort_order LIMIT 1) AS cover_image
       FROM products p
       JOIN categories c ON c.category_id = p.category_id
       JOIN users u ON u.user_id = p.seller_id
       WHERE ${where.join(' AND ')}
       ORDER BY ${SORTS[sort]}
       LIMIT ? OFFSET ?`,
      [...values, limit + 1, offset]
    );

    const hasMore = rows.length > limit;
    const products = rows.slice(0, limit).map((row) => ({
      ...row,
      price: Number(row.price), // MySQL sends DECIMAL as text; the app wants a number
      is_negotiable: Boolean(row.is_negotiable),
    }));

    return res.json({ products, page, hasMore });
  } catch (err) {
    return next(err);
  }
}

// FR-4.4 One listing with all photos and the seller's PUBLIC info.
// GET /api/products/:id   (logged in)
// NFR-7: the seller's email and phone are never sent.
async function getProduct(req, res, next) {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId < 1) {
      return res.status(400).json({ message: 'Invalid listing id' });
    }

    const [rows] = await pool.query(
      `SELECT p.product_id, p.title, p.description, p.price, p.item_condition, p.is_negotiable,
              p.status, p.created_at, p.updated_at,
              c.category_id, c.name AS category,
              u.user_id AS seller_id, u.name AS seller_name, u.department AS seller_department,
              u.year AS seller_year, u.hostel AS seller_hostel, u.profile_image AS seller_image,
              u.is_blocked AS seller_blocked,
              (SELECT COUNT(*) FROM products sp
                WHERE sp.seller_id = u.user_id AND sp.status = 'Active') AS seller_active_listings
       FROM products p
       JOIN categories c ON c.category_id = p.category_id
       JOIN users u ON u.user_id = p.seller_id
       WHERE p.product_id = ?`,
      [productId]
    );
    const row = rows[0];
    const isMine = !!row && row.seller_id === req.user.user_id;
    const isAdmin = req.user.role === 'admin';

    // Hidden listings, and listings of blocked sellers, are only visible to
    // the owner and admins. Everyone else gets "not found" (we don't say why).
    if (!row || ((row.status === 'Hidden' || row.seller_blocked) && !isMine && !isAdmin)) {
      return res.status(404).json({ message: 'This listing is not available' });
    }

    const [images] = await pool.query(
      'SELECT image_id, image_url FROM product_images WHERE product_id = ? ORDER BY sort_order, image_id',
      [productId]
    );

    return res.json({
      product: {
        product_id: row.product_id,
        title: row.title,
        description: row.description,
        price: Number(row.price),
        item_condition: row.item_condition,
        is_negotiable: Boolean(row.is_negotiable),
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        category_id: row.category_id,
        category: row.category,
        images,
        seller: {
          user_id: row.seller_id,
          name: row.seller_name,
          department: row.seller_department,
          year: row.seller_year,
          hostel: row.seller_hostel,
          profile_image: row.seller_image,
          active_listings: Number(row.seller_active_listings),
        },
        is_mine: isMine, // the app shows Edit / Mark sold instead of Chat
      },
    });
  } catch (err) {
    return next(err);
  }
}

// The status changes a SELLER may make (SRS "Listing status rules").
//   from status -> list of statuses it may change to
// Hidden is only changed by an admin; Sold is final.
const SELLER_STATUS_CHANGES = {
  Active: ['Reserved', 'Sold'],
  Reserved: ['Active', 'Sold'],
  Expired: ['Active'], // FR-3.5 renew
  Sold: [],
  Hidden: [],
};

// FR-3.3 Mark a listing Reserved, Sold or Active again.
// PATCH /api/products/:id/status   Body: { status }
async function updateStatus(req, res, next) {
  try {
    const found = await findOwnProduct(req.params.id, req.user);
    if (!found.product) return res.status(found.status).json({ message: found.message });
    const product = found.product;

    const newStatus = String((req.body || {}).status || '');
    if (!['Active', 'Reserved', 'Sold'].includes(newStatus)) {
      return res.status(400).json({ message: 'status must be Active, Reserved or Sold' });
    }
    if (product.status === 'Hidden') {
      return res.status(403).json({ message: 'This listing was hidden by an admin and cannot be changed' });
    }
    if (!SELLER_STATUS_CHANGES[product.status].includes(newStatus)) {
      return res.status(400).json({ message: `A ${product.status} listing cannot be marked ${newStatus}` });
    }

    // updated_at changes automatically (ON UPDATE CURRENT_TIMESTAMP), which
    // also restarts the 60-day expiry clock when an Expired listing is renewed.
    await pool.query('UPDATE products SET status = ? WHERE product_id = ?', [newStatus, product.product_id]);
    return res.json({ message: `Listing marked ${newStatus}`, status: newStatus });
  } catch (err) {
    return next(err);
  }
}

// FR-3.2 Edit own listing.
// PUT /api/products/:id   (multipart/form-data)
// Fields: same as create, plus keep_image_ids = "12,15" (existing photos to keep, in order)
// Files:  images = NEW photos to add. Kept + new must be 1-5 photos.
async function updateProduct(req, res, next) {
  const files = req.files || [];
  const fail = (status, message) => {
    discardUploads(files);
    return res.status(status).json({ message });
  };

  let connection;
  let urls = null; // links of the NEW photos, once stored
  try {
    const found = await findOwnProduct(req.params.id, req.user);
    if (!found.product) return fail(found.status, found.message);
    const product = found.product;

    if (product.status === 'Sold' || product.status === 'Hidden') {
      return fail(400, `A ${product.status} listing cannot be edited`);
    }

    const { error, values } = await readListingFields(req.body);
    if (error) return fail(400, error);

    // Which existing photos stay? They must really belong to this listing.
    const keepText = String((req.body || {}).keep_image_ids || '').trim();
    const keepIds = keepText ? keepText.split(',').map(Number) : [];
    const [existing] = await pool.query(
      'SELECT image_id, image_url FROM product_images WHERE product_id = ?',
      [product.product_id]
    );
    const existingIds = existing.map((img) => img.image_id);
    if (keepIds.some((imgId) => !existingIds.includes(imgId)) || new Set(keepIds).size !== keepIds.length) {
      return fail(400, 'Some of the photos to keep are not part of this listing');
    }
    const total = keepIds.length + files.length;
    if (total === 0) return fail(400, 'Please keep or add at least 1 photo');
    if (total > MAX_PHOTOS) return fail(400, `You can have up to ${MAX_PHOTOS} photos`);
    const removed = existing.filter((img) => !keepIds.includes(img.image_id));

    // Store the new photos first (Cloudinary, or uploads/ on the laptop).
    urls = await storeImages(files, 'products');

    // Save everything together, or nothing.
    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.query(
      `UPDATE products SET title = ?, description = ?, price = ?, category_id = ?,
              item_condition = ?, is_negotiable = ?
       WHERE product_id = ?`,
      [values.title, values.description || null, values.price.toFixed(2), values.categoryId,
        values.condition, values.isNegotiable, product.product_id]
    );
    if (removed.length > 0) {
      await connection.query('DELETE FROM product_images WHERE image_id IN (?)', [removed.map((i) => i.image_id)]);
    }
    // New order: kept photos first (in the order sent), then the new ones. First = cover.
    let order = 0;
    for (const imgId of keepIds) {
      await connection.query('UPDATE product_images SET sort_order = ? WHERE image_id = ?', [order++, imgId]);
    }
    for (const url of urls) {
      await connection.query(
        'INSERT INTO product_images (product_id, image_url, sort_order) VALUES (?, ?, ?)',
        [product.product_id, url, order++]
      );
    }
    await connection.commit();

    // Only after the database is saved: delete the photos that were taken out.
    deleteImages(removed.map((img) => img.image_url));

    return res.json({ message: 'Listing updated', product_id: product.product_id });
  } catch (err) {
    if (connection) await connection.rollback();
    if (urls) deleteImages(urls);
    else discardUploads(files);
    return next(err);
  } finally {
    if (connection) connection.release();
  }
}

// FR-3.2 Delete own listing (and its photo files).
// DELETE /api/products/:id
// Its photos, wishlist entries and chats are removed by the database (ON DELETE CASCADE).
async function deleteProduct(req, res, next) {
  try {
    const found = await findOwnProduct(req.params.id, req.user);
    if (!found.product) return res.status(found.status).json({ message: found.message });
    const product = found.product;

    if (product.status === 'Hidden') {
      return res.status(403).json({ message: 'This listing was hidden by an admin and cannot be deleted yet' });
    }

    const [images] = await pool.query('SELECT image_url FROM product_images WHERE product_id = ?', [
      product.product_id,
    ]);
    await pool.query('DELETE FROM products WHERE product_id = ?', [product.product_id]);
    deleteImages(images.map((img) => img.image_url));

    return res.json({ message: 'Listing deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createProduct, listProducts, getProduct, updateStatus, updateProduct, deleteProduct };
