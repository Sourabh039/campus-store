// Admin: reports (FR-8.4, FR-7.3). Mockup: docs/ui-design/AdminReports.dc.html
//
// Open reports about the same thing are shown as ONE row ("3 reports, by Neha P. +2"),
// and the admin resolves them all together with one action:
//   dismiss        - nothing wrong; an auto-hidden listing comes back (Active)
//   remove_listing - the listing stays hidden for good (only for listing reports)
//   warn_user      - the seller / reported user gets a warning notification
//   block_user     - the seller / reported user can no longer log in (FR-8.5)
// Everyone who reported it is told the outcome (FR-7.3).
const pool = require('../config/db');
const { notify } = require('../utils/notify');
const { disconnectUser } = require('../socket/io');

const STATUS_FILTERS = {
  open: "r.status = 'Open'",
  resolved: "r.status IN ('Resolved', 'Dismissed')",
  all: '1 = 1',
};

// What the admin did, as saved in reports.action_taken and shown to the reporters.
const ACTIONS = {
  dismiss: { label: 'Dismissed', outcome: 'no rule was broken, so no action was taken' },
  remove_listing: { label: 'Listing removed', outcome: 'the listing was removed' },
  warn_user: { label: 'User warned', outcome: 'the user was warned' },
  block_user: { label: 'User blocked', outcome: 'the user was blocked' },
};

// GET /api/admin/reports?status=open|resolved|all
async function listReports(req, res, next) {
  try {
    const status = String(req.query.status || 'open');
    if (!STATUS_FILTERS[status]) {
      return res.status(400).json({ message: 'status must be open, resolved or all' });
    }
    // The WHERE text comes from the fixed list above, never from the user.
    const [rows] = await pool.query(
      `SELECT r.report_id, r.product_id, r.reported_id, r.reason, r.note, r.status,
              r.action_taken, r.created_at,
              rep.name AS reporter_name,
              p.title AS product_title, p.status AS product_status,
              s.user_id AS seller_id, s.name AS seller_name, s.is_blocked AS seller_blocked,
              u.name AS reported_name, u.is_blocked AS reported_blocked
       FROM reports r
       JOIN users rep ON rep.user_id = r.reporter_id
       LEFT JOIN products p ON p.product_id = r.product_id
       LEFT JOIN users s ON s.user_id = p.seller_id
       LEFT JOIN users u ON u.user_id = r.reported_id
       WHERE ${STATUS_FILTERS[status]}
       ORDER BY r.created_at DESC, r.report_id DESC`
    );

    // Group reports about the same listing / user (and with the same status) into one row.
    const groups = new Map();
    for (const r of rows) {
      let kind = 'deleted'; // the listing was deleted after the report
      let id = r.report_id;
      if (r.product_id) {
        kind = 'listing';
        id = r.product_id;
      } else if (r.reported_id) {
        kind = 'user';
        id = r.reported_id;
      }
      // Closed reports are also split by what was done (a warning and a later block = 2 rows).
      const key = `${kind}-${id}-${r.status}-${r.action_taken || ''}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          kind,
          product: kind === 'listing' ? { product_id: r.product_id, title: r.product_title, status: r.product_status } : null,
          // The person an action would be taken against: the seller, or the reported user.
          user:
            kind === 'listing'
              ? { user_id: r.seller_id, name: r.seller_name, is_blocked: Boolean(r.seller_blocked) }
              : kind === 'user'
                ? { user_id: r.reported_id, name: r.reported_name, is_blocked: Boolean(r.reported_blocked) }
                : null,
          status: r.status,
          action_taken: r.action_taken,
          count: 0,
          reasons: [],
          reporters: [],
          notes: [],
          latest_at: r.created_at, // rows are newest first
          report_ids: [],
        });
      }
      const g = groups.get(key);
      g.count += 1;
      g.report_ids.push(r.report_id);
      if (!g.reasons.includes(r.reason)) g.reasons.push(r.reason);
      if (!g.reporters.includes(r.reporter_name)) g.reporters.push(r.reporter_name);
      if (r.note) g.notes.push({ by: r.reporter_name, note: r.note });
    }

    const reports = [...groups.values()].map((g) => ({
      ...g,
      // Open + the listing is hidden = it was hidden automatically after 3 reports (FR-7.2)
      auto_hidden: g.kind === 'listing' && g.status === 'Open' && g.product.status === 'Hidden',
    }));
    return res.json({
      reports,
      open_count: reports.filter((g) => g.status === 'Open').length,
      auto_hidden_count: reports.filter((g) => g.auto_hidden).length,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/admin/reports/resolve
// Body: { product_id OR user_id, action, reason? }
// Resolves ALL open reports about that listing / user at once.
async function resolveReports(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const body = req.body || {};
    const action = String(body.action || '');
    if (!ACTIONS[action]) {
      return res.status(400).json({ message: `action must be one of: ${Object.keys(ACTIONS).join(', ')}` });
    }
    const productId = Number(body.product_id) || null;
    const userId = Number(body.user_id) || null;
    if (!productId === !userId) {
      return res.status(400).json({ message: 'Send product_id OR user_id' });
    }
    if (action === 'remove_listing' && !productId) {
      return res.status(400).json({ message: 'remove_listing is only for listing reports' });
    }
    const note = String(body.reason || '').trim().slice(0, 200);

    // The open reports, and who / what they are about.
    const [open] = await conn.query(
      `SELECT report_id, reporter_id, reason FROM reports
       WHERE status = 'Open' AND ${productId ? 'product_id = ?' : 'reported_id = ?'}`,
      [productId || userId]
    );
    if (open.length === 0) return res.status(404).json({ message: 'No open reports for this' });

    let product = null;
    let targetUserId = userId;
    if (productId) {
      const [[p]] = await conn.query('SELECT product_id, title, status, seller_id FROM products WHERE product_id = ?', [
        productId,
      ]);
      product = p;
      targetUserId = p.seller_id;
    }
    const [[target]] = await conn.query('SELECT user_id, name, role FROM users WHERE user_id = ?', [targetUserId]);
    if (action === 'block_user' && target.role === 'admin') {
      return res.status(400).json({ message: "Admins can't be blocked" });
    }

    // The reasons people gave, used when the admin doesn't type one.
    const reasonText = note || [...new Set(open.map((r) => r.reason))].join(', ');
    const about = product ? `the listing "${product.title}"` : `the user ${target.name}`;
    const toNotify = []; // sent after the database changes are saved

    await conn.beginTransaction();

    if (action === 'dismiss' && product && product.status === 'Hidden') {
      // It was hidden automatically by the reports: bring it back.
      await conn.query("UPDATE products SET status = 'Active' WHERE product_id = ?", [productId]);
      toNotify.push([target.user_id, 'listing_restored', `Your listing "${product.title}" was reviewed and is visible again.`]);
    }
    if (action === 'remove_listing') {
      await conn.query("UPDATE products SET status = 'Hidden' WHERE product_id = ?", [productId]);
      toNotify.push([target.user_id, 'listing_removed', `Your listing "${product.title}" was removed by an admin. Reason: ${reasonText}.`]);
    }
    if (action === 'warn_user') {
      const what = product ? ` about your listing "${product.title}"` : '';
      toNotify.push([target.user_id, 'warning', `Warning from the Campus Store admin${what}. Reason: ${reasonText}. Repeated problems can get your account blocked.`]);
    }
    if (action === 'block_user') {
      await conn.query('UPDATE users SET is_blocked = TRUE, block_reason = ? WHERE user_id = ?', [reasonText, target.user_id]);
    }

    await conn.query(
      `UPDATE reports SET status = ?, resolved_by = ?, action_taken = ?
       WHERE status = 'Open' AND ${productId ? 'product_id = ?' : 'reported_id = ?'}`,
      [action === 'dismiss' ? 'Dismissed' : 'Resolved', req.user.user_id, ACTIONS[action].label, productId || userId]
    );

    await conn.commit();

    // After saving: notifications, and kick a blocked user out of live chat.
    if (action === 'block_user') disconnectUser(target.user_id);
    for (const [uid, type, message] of toNotify) await notify(uid, type, message);
    // FR-7.3 Tell each reporter (once, even if they reported twice in the past).
    const reporters = [...new Set(open.map((r) => r.reporter_id))];
    for (const reporterId of reporters) {
      await notify(reporterId, 'report_resolved', `Thanks for your report about ${about}. We reviewed it: ${ACTIONS[action].outcome}.`);
    }

    return res.json({ message: `${ACTIONS[action].label} (${open.length} report${open.length === 1 ? '' : 's'} closed)` });
  } catch (err) {
    await conn.rollback().catch(() => {});
    return next(err);
  } finally {
    conn.release();
  }
}

module.exports = { listReports, resolveReports };
