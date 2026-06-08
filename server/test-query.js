import 'dotenv/config';
import pool from './db.js';

async function run() {
  try {
    const [rows] = await pool.query('SELECT * FROM auditoria LIMIT 5');
    console.log('rows:', rows);
  } catch (err) {
    console.error('query error', err.message);
  }
  process.exit();
}

run();
