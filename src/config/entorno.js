import { isIP } from 'node:net';

export const LONGITUD_MINIMA_API_KEY = 16;

const LIMITE_PETICIONES_PREDETERMINADO = 100;

const esPuerto = (valor) => Number.isInteger(valor) && valor >= 1 && valor <= 65535;
const esEnteroPositivo = (valor) => Number.isSafeInteger(valor) && valor >= 1;

/** Acepta una IP o una subred CIDR (IPv4 o IPv6), por ejemplo 10.0.0.0/8. */
function esIpOSubred(valor) {
  const [ip, prefijo, ...resto] = valor.split('/');
  const version = isIP(ip);
  if (!version || resto.length) return false;
  if (prefijo === undefined) return true;
  const maximo = version === 4 ? 32 : 128;
  return /^\d+$/.test(prefijo) && Number(prefijo) <= maximo;
}

/**
 * Interpreta TRUST_PROXY: vacío = sin proxy; número = cantidad de proxies de confianza;
 * lista de IP/subredes separadas por comas. `true` se rechaza porque confiaría en
 * cualquier X-Forwarded-For y permitiría falsear la IP ante el límite de peticiones.
 */
export function leerTrustProxy(valor = process.env.TRUST_PROXY) {
  const texto = (valor ?? '').trim();
  if (texto === '' || texto === 'false' || texto === '0') return false;
  if (/^\d+$/.test(texto)) return Number(texto);

  const direcciones = texto.split(',').map((parte) => parte.trim());
  if (direcciones.every(esIpOSubred)) return direcciones;

  throw new Error('TRUST_PROXY debe ser un número de proxies o una lista de IP/subredes separadas por comas.');
}

export function leerLimitePeticiones(valor = process.env.RATE_LIMIT_MAX) {
  if (valor === undefined || valor === '') return LIMITE_PETICIONES_PREDETERMINADO;
  const numero = Number(valor);
  if (!/^\d+$/.test(valor) || !esEnteroPositivo(numero)) {
    throw new Error('RATE_LIMIT_MAX debe ser un entero positivo.');
  }
  return numero;
}

export function leerOrigenesCors(valor = process.env.CORS_ORIGINS) {
  const texto = (valor ?? '').trim();
  if (!texto) return [];

  const origenes = texto.split(',').map((origen) => origen.trim());
  if (origenes.some((origen) => !origen)) {
    throw new Error('CORS_ORIGINS debe contener orígenes HTTP/HTTPS válidos separados por comas.');
  }

  const normalizados = origenes.map((origen) => {
    let url;
    try {
      url = new URL(origen);
    } catch {
      throw new Error('CORS_ORIGINS debe contener orígenes HTTP/HTTPS válidos separados por comas.');
    }

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      throw new Error('CORS_ORIGINS debe contener orígenes HTTP/HTTPS válidos sin rutas ni credenciales.');
    }
    return url.origin;
  });

  return [...new Set(normalizados)];
}

/**
 * Revisa todas las variables de entorno y lanza un único error con todos los problemas.
 * Se llama al arrancar, antes de cargar la app y el pool de conexiones.
 */
export function validarEntorno(entorno = process.env) {
  const errores = [];

  for (const clave of ['DB_HOST', 'DB_USER', 'DB_NAME']) {
    if (!entorno[clave]) errores.push(`${clave} es obligatoria.`);
  }
  if (entorno.PORT && !esPuerto(Number(entorno.PORT))) {
    errores.push('PORT debe ser un entero entre 1 y 65535.');
  }
  if (entorno.DB_PORT && !esPuerto(Number(entorno.DB_PORT))) {
    errores.push('DB_PORT debe ser un entero entre 1 y 65535.');
  }
  if (entorno.DB_CONNECTION_LIMIT && !esEnteroPositivo(Number(entorno.DB_CONNECTION_LIMIT))) {
    errores.push('DB_CONNECTION_LIMIT debe ser un entero positivo.');
  }
  if (!entorno.API_KEY || entorno.API_KEY.length < LONGITUD_MINIMA_API_KEY) {
    errores.push(`API_KEY es obligatoria y debe tener al menos ${LONGITUD_MINIMA_API_KEY} caracteres.`);
  }
  for (const [nombre, leer] of [
    ['TRUST_PROXY', leerTrustProxy],
    ['RATE_LIMIT_MAX', leerLimitePeticiones],
    ['CORS_ORIGINS', leerOrigenesCors],
  ]) {
    try {
      leer(entorno[nombre]);
    } catch (error) {
      errores.push(error.message);
    }
  }

  if (errores.length) {
    throw new Error(`Configuración inválida:\n- ${errores.join('\n- ')}`);
  }
}
