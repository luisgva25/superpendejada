// simple script to verify database connection
import pool from './db.js';

async function test() {
  try {
    const [rows] = await pool.query('SELECT NOW() AS now');
    console.log('Database connected, current time:', rows[0].now);
    process.exit(0);
  } catch (err) {
    console.error('Connection failed:', err.message);
    process.exit(1);
  }
}

test();
