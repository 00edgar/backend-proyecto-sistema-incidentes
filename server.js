import 'dotenv/config';
import app from './src/app.js';
import { pool } from './src/config/db.js';

const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT debe ser un entero entre 1 y 65535.');
}

const server = app.listen(port, () => {
  console.log(`API escuchando en el puerto ${port}`);
});

const cerrarServidor = () => {
  server.close(async (error) => {
    if (error) {
      console.error('Error al cerrar el servidor:', error);
      process.exitCode = 1;
    }
    await pool.end();
  });
};

process.on('SIGINT', cerrarServidor);
process.on('SIGTERM', cerrarServidor);