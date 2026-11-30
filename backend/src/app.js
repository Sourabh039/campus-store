// Express app: middleware + routes. server.js starts it.
const path = require('path');
const express = require('express');
const cors = require('cors');
const pool = require('./config/db');

const app = express();

app.use(cors());
app.use(express.json());

// Uploaded photos: a file saved as backend/uploads/products/abc.jpg
// can be opened at http://<server>:5000/uploads/products/abc.jpg
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Health check: open http://localhost:5000/api/health in a browser,
// or call it from the mobile app to confirm the phone can reach the server.
app.get('/api/health', async (req, res) => {
  let database;
  try {
    await pool.query('SELECT 1');
    database = 'connected';
  } catch (err) {
    database = `error: ${err.code || err.message}`;
  }
  res.json({ status: 'ok', app: 'Campus Store API', database });
});

// Feature routes get added here as they are built.
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/chats', require('./routes/chatRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Unknown route
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Central error handler: any `next(err)` ends up here.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

module.exports = app;
