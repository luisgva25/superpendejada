import pool from './server/db.js';

(async () => {
  try {
    const [rows] = await pool.query('SHOW TABLES');
    console.log(rows);
  } catch (e) {
    console.error('ERROR', e);
  } finally {
    await pool.end();
  }
})();