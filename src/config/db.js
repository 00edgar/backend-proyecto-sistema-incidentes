import 'dotenv/config';
import mysql from 'mysql2/promise';

// La configuración se valida al arrancar (src/config/entorno.js). createPool no abre
// conexiones hasta la primera consulta.
export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0,
});

export async function verificarConexion() {
  await pool.query('SELECT 1');
}
