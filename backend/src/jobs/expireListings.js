// FR-3.5 Listings not updated for 60 days become Expired (and can be renewed).
//
// A small "job" that the server runs by itself: once when it starts, then every 6 hours.
// It finds Active listings whose updated_at is older than 60 days, marks them Expired
// (so they leave Home), and tells each seller with a notification (M9).
// "Updated" = any change: editing, changing status, renewing. Renew = status back to Active,
// which sets updated_at to now, so the 60 days start again.
const pool = require('../config/db');
const { notify } = require('../utils/notify');

const EXPIRE_AFTER_DAYS = 60;
const CHECK_EVERY_HOURS = 6;

async function expireOldListings() {
  // 1. Which listings are too old? (MySQL does the date maths)
  const [rows] = await pool.query(
    `SELECT product_id, seller_id, title FROM products
     WHERE status = 'Active' AND updated_at < NOW() - INTERVAL ? DAY`,
    [EXPIRE_AFTER_DAYS]
  );
  if (rows.length === 0) return 0;

  // 2. Expire exactly those (status = 'Active' again, in case one was just renewed or sold).
  const ids = rows.map((r) => r.product_id);
  await pool.query("UPDATE products SET status = 'Expired' WHERE product_id IN (?) AND status = 'Active'", [ids]);

  // 3. Tell each seller.
  for (const r of rows) {
    await notify(
      r.seller_id,
      'listing_expired',
      `Your listing "${r.title}" expired after ${EXPIRE_AFTER_DAYS} days without changes. Renew it from your profile to show it again.`
    );
  }
  return rows.length;
}

// Called once from server.js.
function startExpiryJob() {
  async function run() {
    try {
      const count = await expireOldListings();
      if (count > 0) console.log(`Expiry job: ${count} listing(s) marked Expired`);
    } catch (err) {
      // Never crash the server because of this job; just log it and try again next time.
      console.error('Expiry job failed:', err.message);
    }
  }
  run();
  setInterval(run, CHECK_EVERY_HOURS * 60 * 60 * 1000);
}

module.exports = { startExpiryJob, expireOldListings, EXPIRE_AFTER_DAYS };
