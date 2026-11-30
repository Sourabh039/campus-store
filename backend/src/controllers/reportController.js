// Report controller (M7).
// FR-7.1 Report a listing or a user, with a reason and an optional note.
// FR-6.6 Reporting a chat = reporting the other person in it (the note says which chat).
// FR-7.2 A listing with 3 or more open reports is hidden until an admin reviews it,
//        and the seller is told why (FR-9.2).
const pool = require('../config/db');
const { findMyConversation } = require('./chatController');
const { notify } = require('../utils/notify');

const REASONS = ['Spam', 'Fake', 'Prohibited item', 'Abuse', 'Other'];
const MAX_NOTE = 500;
const AUTO_HIDE_AT = 3;

function readId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// POST /api/reports
// Body: { reason, note?, and ONE of: product_id | user_id | conversation_id }
async function createReport(req, res, next) {
  try {
    const body = req.body || {};
    const me = req.user.user_id;

    const reason = String(body.reason || '');
    if (!REASONS.includes(reason)) {
      return res.status(400).json({ message: `Choose a reason: ${REASONS.join(', ')}` });
    }
    let note = String(body.note || '').trim();
    if (note.length > MAX_NOTE) {
      return res.status(400).json({ message: `The note must be ${MAX_NOTE} characters or less` });
    }

    const targets = ['product_id', 'user_id', 'conversation_id'].filter((k) => body[k] !== undefined && body[k] !== null);
    if (targets.length !== 1) {
      return res.status(400).json({ message: 'Report one thing: a listing, a user or a chat' });
    }

    let productId = null;
    let reportedId = null;
    let product = null;

    if (targets[0] === 'product_id') {
      // ---- A listing ----
      productId = readId(body.product_id);
      if (!productId) return res.status(400).json({ message: 'Invalid product_id' });
      const [rows] = await pool.query('SELECT product_id, seller_id, title, status FROM products WHERE product_id = ?', [
        productId,
      ]);
      product = rows[0];
      // Hidden listings are already waiting for an admin, and buyers can't see them.
      if (!product || product.status === 'Hidden') {
        return res.status(404).json({ message: 'This listing is not available' });
      }
      if (product.seller_id === me) return res.status(400).json({ message: "You can't report your own listing" });
    } else if (targets[0] === 'user_id') {
      // ---- A user ----
      reportedId = readId(body.user_id);
      if (!reportedId) return res.status(400).json({ message: 'Invalid user_id' });
      if (reportedId === me) return res.status(400).json({ message: "You can't report yourself" });
      const [rows] = await pool.query('SELECT user_id FROM users WHERE user_id = ?', [reportedId]);
      if (rows.length === 0) return res.status(404).json({ message: 'User not found' });
    } else {
      // ---- A chat: report the other person in it ----
      const found = await findMyConversation(body.conversation_id, req.user);
      if (!found.conversation) return res.status(found.status).json({ message: found.message });
      const conv = found.conversation;
      reportedId = conv.buyer_id === me ? conv.seller_id : conv.buyer_id;
      note = `[Chat #${conv.conversation_id}] ${note}`.trim().slice(0, MAX_NOTE);
    }

    // One open report per person per target (stops one user hiding a listing alone).
    const [already] = await pool.query(
      `SELECT report_id FROM reports
       WHERE reporter_id = ? AND status = 'Open'
         AND ${productId ? 'product_id = ?' : 'reported_id = ?'}`,
      [me, productId || reportedId]
    );
    if (already.length > 0) {
      return res.status(409).json({ message: 'You have already reported this. Our admin team will review it.' });
    }

    await pool.query('INSERT INTO reports (reporter_id, product_id, reported_id, reason, note) VALUES (?, ?, ?, ?, ?)', [
      me,
      productId,
      reportedId,
      reason,
      note || null,
    ]);

    // FR-7.2 Third open report on a listing: hide it until an admin looks at it.
    let hidden = false;
    if (productId) {
      const [[{ open }]] = await pool.query(
        "SELECT COUNT(*) AS open FROM reports WHERE product_id = ? AND status = 'Open'",
        [productId]
      );
      if (Number(open) >= AUTO_HIDE_AT) {
        const [upd] = await pool.query(
          "UPDATE products SET status = 'Hidden' WHERE product_id = ? AND status <> 'Hidden'",
          [productId]
        );
        if (upd.affectedRows > 0) {
          hidden = true;
          // FR-9.2 Tell the seller, with the reason.
          await notify(
            product.seller_id,
            'listing_hidden',
            `Your listing "${product.title}" was hidden after several reports. An admin will review it soon.`
          );
        }
      }
    }

    return res.status(201).json({ message: 'Thanks for reporting. Our admin team will review it.', hidden });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createReport, REASONS };
