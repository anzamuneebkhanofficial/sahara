import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sahara_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('[MySQL] Connected successfully to database:', process.env.DB_NAME || 'sahara_db');
    connection.release();
    return true;
  } catch (error) {
    console.error('[MySQL] Database connection failed:', {
      code: error.code,
      message: error.message,
      stack: error.stack,
    });
    return false;
  }
}

export default pool;
