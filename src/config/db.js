import 'dotenv/config';
import mysql from 'mysql2/promise';

const configRequerida = ['DB_HOST', 'DB_USER', 'DB_NAME'];
const configFaltante = configRequerida.filter((clave) => !process.env[clave]);

if (configFaltante.length > 0) {
  throw new Error(`Falta configuración de la base de datos: ${configFaltante.join(', ')}.`);
}

const puerto = Number(process.env.DB_PORT || 3306);
if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
  throw new Error('DB_PORT debe ser un entero entre 1 y 65535.');
}

const limiteConexiones = Number(process.env.DB_CONNECTION_LIMIT || 10);
if (!Number.isInteger(limiteConexiones) || limiteConexiones < 1) {
  throw new Error('DB_CONNECTION_LIMIT debe ser un entero positivo.');
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: puerto,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: limiteConexiones,
  queueLimit: 0,
});

export async function verificarConexion() {
  await pool.query('SELECT 1');
}

export default pool;
