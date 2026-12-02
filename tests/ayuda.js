// Configuración mínima para cargar la app sin una base de datos real.
process.env.DB_HOST ??= 'localhost';
process.env.DB_USER ??= 'pruebas';
process.env.DB_NAME ??= 'sistema_incidentes';
process.env.API_KEY = 'clave-de-pruebas-0123456789';
// Cuota amplia para que el limitador no interfiera; tests/limite.test.js usa su propio valor.
process.env.RATE_LIMIT_MAX ??= '10000';

export const API_KEY = process.env.API_KEY;

const { pool } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');

/**
 * Sustituye pool.execute y pool.query. Cada manejador es [regex, respuesta]:
 * la primera regex que coincide con el SQL decide el resultado, que puede ser
 * un valor (se envuelve como [valor]) o una función (sql, params) => valor.
 * Devuelve el registro de consultas ejecutadas.
 */
export function simularBaseDatos(manejadores) {
  const consultas = [];
  const responder = async (sql, params = []) => {
    consultas.push({ sql, params });
    for (const [patron, respuesta] of manejadores) {
      if (patron.test(sql)) {
        const valor = typeof respuesta === 'function' ? await respuesta(sql, params) : respuesta;
        if (valor instanceof Error) throw valor;
        return [valor];
      }
    }
    throw new Error(`Consulta no simulada: ${sql}`);
  };
  pool.execute = responder;
  pool.query = responder;
  return consultas;
}

export function errorMysql(code) {
  return Object.assign(new Error(code), { code });
}

/** Levanta la app en un puerto libre y devuelve una función para hacer peticiones. */
export async function iniciarServidor() {
  const servidor = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${servidor.address().port}`;

  const pedir = async (metodo, ruta, { cuerpo, apiKey, crudo, origen, encabezadosAdicionales = {} } = {}) => {
    const headers = { ...encabezadosAdicionales };
    if (cuerpo !== undefined || crudo !== undefined) headers['content-type'] = 'application/json';
    if (apiKey) headers['x-api-key'] = apiKey;
    if (origen) headers.origin = origen;
    const respuesta = await fetch(base + ruta, {
      method: metodo,
      headers,
      body: crudo ?? (cuerpo === undefined ? undefined : JSON.stringify(cuerpo)),
    });
    const texto = await respuesta.text();
    return {
      status: respuesta.status,
      cuerpo: texto ? JSON.parse(texto) : null,
      encabezados: respuesta.headers,
    };
  };

  const cerrar = async () => {
    await new Promise((resolve) => servidor.close(resolve));
    await pool.end();
  };

  return { pedir, cerrar };
}
