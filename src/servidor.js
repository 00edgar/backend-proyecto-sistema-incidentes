import { validarEntorno } from './config/entorno.js';
import { describirError } from './utils/errores.js';

/** Inicia el servidor HTTP; rechaza la promesa si el puerto no está disponible. */
export function escuchar(app, puerto) {
  return new Promise((resolve, reject) => {
    const servidor = app.listen(puerto, (error) => (error ? reject(error) : resolve(servidor)));
  });
}

/**
 * Valida la configuración, comprueba la base de datos y empieza a atender peticiones.
 * La app y el pool se cargan después de validar, para que un error de configuración
 * se muestre como un mensaje claro y no como una excepción al importar.
 */
export async function iniciar() {
  validarEntorno();

  const { pool, verificarConexion } = await import('./config/db.js');
  const { default: app } = await import('./app.js');
  const puerto = Number(process.env.PORT || 3000);

  let servidor;
  try {
    await verificarConexion();
    servidor = await escuchar(app, puerto);
  } catch (error) {
    await pool.end().catch(() => {});
    throw new Error(`No se pudo iniciar la API: ${describirError(error)}`, { cause: error });
  }
  console.log(`API escuchando en el puerto ${puerto}`);

  const cerrar = () => {
    servidor.close(async (error) => {
      if (error) {
        console.error('Error al cerrar el servidor:', describirError(error));
        process.exitCode = 1;
      }
      try {
        await pool.end();
      } catch (errorPool) {
        console.error('Error al cerrar el pool de conexiones:', describirError(errorPool));
        process.exitCode = 1;
      }
    });
  };
  process.once('SIGINT', cerrar);
  process.once('SIGTERM', cerrar);

  return servidor;
}
