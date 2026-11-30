// Admin routes: /api/admin/...  (M8)
// router.use() puts the two guards in front of EVERY route below:
// you must be logged in (requireAuth) AND have role = admin (isAdmin, NFR-6).
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { isAdmin } = require('../middleware/isAdmin');
const admin = require('../controllers/adminController');
const { listReports, resolveReports } = require('../controllers/adminReportController');

const router = express.Router();
router.use(requireAuth, isAdmin);

router.get('/stats', admin.getStats); // FR-8.2 dashboard

router.get('/reports', listReports); // FR-8.4 reports (?status=open|resolved|all)
router.post('/reports/resolve', resolveReports); // FR-8.4 dismiss / remove / warn / block

router.get('/products', admin.listProducts); // FR-8.3 all listings
router.patch('/products/:id/status', admin.setProductStatus); // FR-8.3 hide / restore
router.delete('/products/:id', admin.deleteProduct); // FR-8.3 delete

router.get('/users', admin.listUsers); // users (?filter=all|blocked&search=)
router.patch('/users/:id/block', admin.setUserBlocked); // FR-8.5 block / unblock

router.get('/categories', admin.listCategories); // FR-8.6
router.post('/categories', admin.createCategory);
router.put('/categories/:id', admin.updateCategory);

module.exports = router;
