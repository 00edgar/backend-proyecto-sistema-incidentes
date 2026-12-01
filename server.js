import 'dotenv/config';
import app from './src/app.js';
import { pool, verificarConexion } from './src/config/db.js';
import { validarConfiguracionApiKey } from './src/middlewares/autenticar.js';

const puerto = Number(process.env.PORT || 3000);

if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
  throw new Error('PORT debe ser un entero entre 1 y 65535.');
}

async function iniciar() {
  validarConfiguracionApiKey();

  try {
    await verificarConexion();
  } catch (error) {
    console.error('No se pudo conectar a la base de datos:', error.message);
    await pool.end().catch(() => {});
    process.exit(1);
  }

  const servidor = app.listen(puerto, () => {
    console.log(`API escuchando en el puerto ${puerto}`);
  });

  const cerrarServidor = () => {
    servidor.close(async (error) => {
      if (error) {
        console.error('Error al cerrar el servidor:', error);
        process.exitCode = 1;
      }
      try {
        await pool.end();
      } catch (errorPool) {
        console.error('Error al cerrar el pool de conexiones:', errorPool);
        process.exitCode = 1;
      }
    });
  };

  process.on('SIGINT', cerrarServidor);
  process.on('SIGTERM', cerrarServidor);
}

iniciar().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
