// Run with: npm run db:check
// Confirms the backend can reach MySQL and that schema.sql has been run.
const pool = require('./db');

(async () => {
  try {
    const [rows] = await pool.query('SHOW TABLES');
    console.log(`Connected to MySQL. Tables found: ${rows.length}`);
    rows.forEach((r) => console.log('  -', Object.values(r)[0]));
    if (rows.length === 0) console.log('No tables yet: run backend/database/schema.sql in MySQL Workbench.');
  } catch (err) {
    console.error('Could not connect to MySQL:', err.message);
    console.error('Check DB_USER / DB_PASSWORD / DB_NAME in backend/.env');
  } finally {
    await pool.end();
  }
})();
