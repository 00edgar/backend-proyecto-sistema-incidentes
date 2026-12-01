import HttpError from '../utils/HttpError.js';

// Errores de MySQL que provienen de datos del cliente y no de una falla del servidor.
const ERRORES_MYSQL = {
  ER_NO_REFERENCED_ROW_2: { status: 400, mensaje: 'La categoría, usuario o registro relacionado no existe.' },
  ER_DATA_TOO_LONG: { status: 400, mensaje: 'Uno de los textos excede la longitud permitida.' },
};

export function manejarErrores(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo JSON no tiene un formato válido.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la solicitud excede el tamaño permitido.' });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (ERRORES_MYSQL[error.code]) {
    const { status, mensaje } = ERRORES_MYSQL[error.code];
    return res.status(status).json({ error: mensaje });
  }
  if (error.expose && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: 'La solicitud no es válida.' });
  }

  console.error(error);
  return res.status(500).json({ error: 'Error interno del servidor.' });
}
