import { createHash, timingSafeEqual } from 'node:crypto';
import HttpError from '../utils/HttpError.js';

const LONGITUD_MINIMA_API_KEY = 16;

const huella = (valor) => createHash('sha256').update(valor).digest();

export function validarConfiguracionApiKey() {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey.length < LONGITUD_MINIMA_API_KEY) {
    throw new Error(`API_KEY es obligatoria y debe tener al menos ${LONGITUD_MINIMA_API_KEY} caracteres.`);
  }
}

/**
 * Protege las operaciones de escritura con una clave compartida enviada en
 * el encabezado `x-api-key`. La comparación se hace en tiempo constante.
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
