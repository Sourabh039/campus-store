// Auth "guard": put this in front of any route that needs a logged-in user.
// It reads the header   Authorization: Bearer <token>
// checks the token, loads the user, and puts them on req.user.
// If anything is wrong, the request stops here with 401 (or 403 if blocked).
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Checks a token and loads its user. Shared by requireAuth (REST) and the chat socket.
// Returns { user } or { status, message } for the error reply.
async function userFromToken(token) {
  if (!token) return { status: 401, message: 'Please log in first' };

  // Check the signature and expiry. jwt.verify throws if the token is fake or old.
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return { status: 401, message: 'Your session has expired. Please log in again.' };
  }

  // Load the user fresh from the database, so a user blocked
  // after logging in is stopped straight away.
  const [rows] = await pool.query(
    `SELECT user_id, name, email, phone, department, year, hostel, profile_image,
            role, is_blocked, block_reason
     FROM users WHERE user_id = ?`,
    [payload.userId]
  );
  const user = rows[0];
  if (!user) return { status: 401, message: 'Account not found. Please log in again.' };
  if (user.is_blocked) {
    return { status: 403, message: `Your account is blocked. Reason: ${user.block_reason || 'not given'}` };
  }

  // Hand back the user without the block fields.
  delete user.is_blocked;
  delete user.block_reason;
  return { user };
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [type, token] = header.split(' ');
    const result = await userFromToken(type === 'Bearer' ? token : null);
    if (!result.user) return res.status(result.status).json({ message: result.message });
    req.user = result.user;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireAuth, userFromToken };
