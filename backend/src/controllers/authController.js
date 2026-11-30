// Auth controller: the code that runs for each /api/auth/... request.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { sendOtpEmail } = require('../utils/sendEmail');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9]{10}$/;
const OTP_PATTERN = /^[0-9]{6}$/;
const OTP_MINUTES = 10;

// Makes a random 6-digit code (e.g. "042917"), saves it on the user with an
// expiry time, and sends it. Used by register, send-otp and forgot-password.
async function createAndSendOtp(userId, email, purpose = 'verify') {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');

  // MySQL works out the expiry time itself (NOW() + 10 minutes),
  // so the server clock and the database clock can never disagree.
  await pool.query(
    'UPDATE users SET otp_code = ?, otp_expires_at = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE user_id = ?',
    [code, OTP_MINUTES, userId]
  );

  wrongResetTries.delete(email); // a new code = a fresh 5 tries
  await sendOtpEmail(email, code, purpose);
}

// Wrong reset codes per email (kept in memory). After MAX_RESET_TRIES wrong codes the
// code is cancelled, so nobody can try all 1,000,000 codes. (Restarting the server
// clears this list, which is fine: the code also expires after 10 minutes.)
const MAX_RESET_TRIES = 5;
const wrongResetTries = new Map();

// Makes the login token. It stores only the user id and role, signed with JWT_SECRET.
// Used by login and verify-otp.
function makeToken(user) {
  return jwt.sign(
    { userId: user.user_id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// The user's OWN profile, safe to send back (never the password hash or OTP).
function ownProfile(user) {
  return {
    user_id: user.user_id,
    name: user.name,
    email: user.email,
    phone: user.phone, // their OWN phone, for the Edit profile form
    department: user.department,
    year: user.year,
    hostel: user.hostel,
    profile_image: user.profile_image,
    role: user.role,
  };
}

// FR-1.1 Register a new student.
// POST /api/auth/register
// Body: { name, email, phone, password, department, year }
async function register(req, res, next) {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const department = String(body.department || '').trim();
    const year = Number(body.year);

    // 1. Check the input (NFR-5: always validate on the server).
    if (!name || !email || !phone || !password || !department || !body.year) {
      return res.status(400).json({
        message: 'Name, email, phone, password, department and year are required',
      });
    }
    if (name.length > 100) {
      return res.status(400).json({ message: 'Name must be 100 characters or less' });
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 150) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (!PHONE_PATTERN.test(phone)) {
      return res.status(400).json({ message: 'Phone number must be 10 digits' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (department.length > 100) {
      return res.status(400).json({ message: 'Department must be 100 characters or less' });
    }
    if (!Number.isInteger(year) || year < 1 || year > 4) {
      return res.status(400).json({ message: 'Year must be a number from 1 to 4' });
    }

    // 2. Make sure the email is not already registered.
    const [existing] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    // 3. Hash the password (FR-1.4: never store the real password).
    const passwordHash = await bcrypt.hash(password, 10);

    // 4. Save the user. is_verified stays FALSE until the email OTP is checked (FR-1.2).
    const [result] = await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, department, year)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, email, phone, passwordHash, department, year]
    );

    // 5. Send the first OTP straight away (FR-1.2).
    await createAndSendOtp(result.insertId, email);

    // 6. Reply without the password hash or the OTP.
    return res.status(201).json({
      message: 'Account created. We sent a 6-digit code to your email.',
      user: {
        user_id: result.insertId,
        name,
        email,
        department,
        year,
        is_verified: false,
      },
    });
  } catch (err) {
    // Two people registering the same email at the exact same moment.
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    return next(err);
  }
}

// FR-1.2 Send (or re-send) a verification code.
// POST /api/auth/send-otp
// Body: { email }
async function sendOtp(req, res, next) {
  try {
    const email = String((req.body || {}).email || '').trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const [rows] = await pool.query('SELECT user_id, is_verified FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'No account found with this email' });
    }
    if (rows[0].is_verified) {
      return res.status(400).json({ message: 'This account is already verified. Please log in.' });
    }

    // A new code replaces the old one, so only the latest code works.
    await createAndSendOtp(rows[0].user_id, email);
    return res.json({ message: 'A new 6-digit code was sent to your email.' });
  } catch (err) {
    return next(err);
  }
}

// FR-1.2 Check the code and activate the account.
// The correct code proves the email belongs to this person, so we log them in
// straight away (same reply as /login) - no need to type the password again.
// POST /api/auth/verify-otp
// Body: { email, otp }
async function verifyOtp(req, res, next) {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();

    if (!EMAIL_PATTERN.test(email) || !OTP_PATTERN.test(otp)) {
      return res.status(400).json({ message: 'Email and a 6-digit code are required' });
    }

    // Ask MySQL whether the code has expired (same clock that set it).
    const [rows] = await pool.query(
      `SELECT user_id, name, email, phone, department, year, hostel, profile_image, role,
              is_verified, is_blocked, block_reason, otp_code,
              (otp_expires_at > NOW()) AS still_valid
       FROM users WHERE email = ?`,
      [email]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'No account found with this email' });
    }
    const user = rows[0];

    if (user.is_verified) {
      return res.status(400).json({ message: 'This account is already verified. Please log in.' });
    }
    if (!user.otp_code || user.otp_code !== otp) {
      return res.status(400).json({ message: 'Wrong code. Please check and try again.' });
    }
    if (!user.still_valid) {
      return res.status(400).json({ message: 'This code has expired. Please request a new one.' });
    }

    // Correct code: activate the account and clear the code so it can't be reused.
    await pool.query(
      'UPDATE users SET is_verified = TRUE, otp_code = NULL, otp_expires_at = NULL WHERE user_id = ?',
      [user.user_id]
    );

    // Blocked users still get verified, but are not logged in (FR-1.6).
    if (user.is_blocked) {
      return res.status(403).json({
        message: `Email verified, but your account is blocked. Reason: ${user.block_reason || 'not given'}`,
      });
    }

    return res.json({ message: 'Email verified', token: makeToken(user), user: ownProfile(user) });
  } catch (err) {
    return next(err);
  }
}

// FR-1.3 Log in with email + password and get a token (valid 7 days).
// FR-1.6 Blocked users are refused and told why.
// POST /api/auth/login
// Body: { email, password }
async function login(req, res, next) {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // 1. Find the user.
    const [rows] = await pool.query(
      `SELECT user_id, name, email, phone, password_hash, department, year, hostel,
              profile_image, role, is_verified, is_blocked, block_reason
       FROM users WHERE email = ?`,
      [email]
    );
    const user = rows[0];

    // 2. Check the password against the stored bcrypt hash.
    //    Same message for "no such email" and "wrong password", so nobody can
    //    use the login form to find out which emails are registered.
    const passwordOk = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!passwordOk) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    // 3. Blocked by the admin? (FR-1.6)
    if (user.is_blocked) {
      return res.status(403).json({
        message: `Your account is blocked. Reason: ${user.block_reason || 'not given'}`,
      });
    }

    // 4. Email not verified yet? The app can use `needsVerification` to open the OTP screen.
    if (!user.is_verified) {
      return res.status(403).json({
        message: 'Please verify your email first. We can send you a new code.',
        needsVerification: true,
      });
    }

    // 5. Send a token and the user's own profile.
    return res.json({ message: 'Logged in', token: makeToken(user), user: ownProfile(user) });
  } catch (err) {
    return next(err);
  }
}

// FR-1.5 Forgot password, step 1: email a reset code.
// POST /api/auth/forgot-password   Body: { email }
// The reply is the SAME whether or not the email has an account, so this form
// can't be used to find out who is registered.
async function forgotPassword(req, res, next) {
  try {
    const email = String((req.body || {}).email || '').trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    const [rows] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (rows.length > 0) {
      await createAndSendOtp(rows[0].user_id, email, 'reset');
    }
    return res.json({ message: 'If an account exists for this email, we sent it a 6-digit code.' });
  } catch (err) {
    return next(err);
  }
}

// FR-1.5 Forgot password, step 2: check the code and set the new password.
// The right code proves the email is theirs, so they are logged in straight away.
// POST /api/auth/reset-password   Body: { email, otp, password }
async function resetPassword(req, res, next) {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();
    const password = String(body.password || '');

    if (!EMAIL_PATTERN.test(email) || !OTP_PATTERN.test(otp)) {
      return res.status(400).json({ message: 'Email and a 6-digit code are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const [rows] = await pool.query(
      `SELECT user_id, name, email, phone, department, year, hostel, profile_image, role,
              is_blocked, block_reason, otp_code, (otp_expires_at > NOW()) AS still_valid
       FROM users WHERE email = ?`,
      [email]
    );
    const user = rows[0];
    // No account, or no code was asked for: same message as a wrong code.
    if (!user || !user.otp_code) {
      return res.status(400).json({ message: 'Wrong or expired code. Please request a new one.' });
    }
    if (user.otp_code !== otp) {
      const tries = (wrongResetTries.get(email) || 0) + 1;
      if (tries >= MAX_RESET_TRIES) {
        wrongResetTries.delete(email);
        await pool.query('UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE user_id = ?', [user.user_id]);
        return res.status(400).json({ message: 'Too many wrong codes. Please request a new one.' });
      }
      wrongResetTries.set(email, tries);
      const left = MAX_RESET_TRIES - tries;
      return res.status(400).json({ message: `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` });
    }
    if (!user.still_valid) {
      return res.status(400).json({ message: 'This code has expired. Please request a new one.' });
    }

    // Save the new password (bcrypt hash, FR-1.4) and use up the code.
    // The code was sent to their email, so the email is verified too.
    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query(
      `UPDATE users SET password_hash = ?, otp_code = NULL, otp_expires_at = NULL, is_verified = TRUE
       WHERE user_id = ?`,
      [passwordHash, user.user_id]
    );
    wrongResetTries.delete(email);

    if (user.is_blocked) {
      return res.status(403).json({
        message: `Password changed, but your account is blocked. Reason: ${user.block_reason || 'not given'}`,
      });
    }
    return res.json({ message: 'Password changed', token: makeToken(user), user: ownProfile(user) });
  } catch (err) {
    return next(err);
  }
}

// Who is logged in? The app calls this when it opens, using the saved token.
// GET /api/auth/me   (needs Authorization: Bearer <token>)
// requireAuth has already checked the token and put the user on req.user.
async function me(req, res) {
  return res.json({ user: req.user });
}

module.exports = { register, sendOtp, verifyOtp, login, forgotPassword, resetPassword, me };
