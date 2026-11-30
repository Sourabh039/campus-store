require('dotenv').config({ quiet: true });
const http = require('http');
const app = require('./app');
const { initSocket } = require('./socket');
const { startExpiryJob } = require('./jobs/expireListings');

const PORT = process.env.PORT || 5000;

// One server for both: the REST API (Express) and live chat (Socket.IO).
const server = http.createServer(app);
initSocket(server);

// 0.0.0.0 lets your phone on the same Wi-Fi reach the server.
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Campus Store API running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log('Live chat (Socket.IO) is on the same port');
  startExpiryJob(); // FR-3.5 checks for 60-day-old listings now and every 6 hours
});
