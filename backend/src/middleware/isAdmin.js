// Admin "guard" (NFR-6): put it AFTER requireAuth on every /api/admin route.
//   router.get('/stats', requireAuth, isAdmin, getStats);
// requireAuth already checked the token and loaded req.user; this checks the role.
function isAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admins only' });
  }
  return next();
}

module.exports = { isAdmin };
