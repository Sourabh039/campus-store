// Report routes: /api/reports  (the admin side comes with the admin panel, step 8)
const express = require('express');
const { createReport } = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuth, createReport); // FR-7.1 / FR-6.6 report a listing, user or chat

module.exports = router;
