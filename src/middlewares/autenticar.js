import { createHash, timingSafeEqual } from 'node:crypto';
import HttpError from '../utils/HttpError.js';

const huella = (valor) => createHash('sha256').update(valor).digest();

/**
 * Protege las operaciones de escritura con una clave compartida enviada en
 * el encabezado `x-api-key`. La comparación se hace en tiempo constante.
 * `server.js` no arranca sin API_KEY; el 503 cubre el caso de usar la app
 * desde otro punto de entrada sin configurarla.
 */
export function requerirApiKey(req, res, next) {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    return next(new HttpError(503, 'La autenticación no está configurada en el servidor.'));
  }

  const recibida = req.get('x-api-key');
  if (!recibida || !timingSafeEqual(huella(recibida), huella(apiKey))) {
    return next(new HttpError(401, 'Credenciales inválidas o ausentes.'));
  }

  return next();
}
