// Auth routes: connects each /api/auth/... URL to a controller function.
const express = require('express');
const {
  register,
  sendOtp,
  verifyOtp,
  login,
  forgotPassword,
  resetPassword,
  me,
} = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register); // FR-1.1
router.post('/send-otp', sendOtp); // FR-1.2 (also used to re-send)
router.post('/verify-otp', verifyOtp); // FR-1.2
router.post('/login', login); // FR-1.3, FR-1.6
router.post('/forgot-password', forgotPassword); // FR-1.5 step 1: email a code
router.post('/reset-password', resetPassword); // FR-1.5 step 2: code + new password
router.get('/me', requireAuth, me); // needs a token

module.exports = router;
