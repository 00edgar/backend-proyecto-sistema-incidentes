export function manejarErrores(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.status && error.status >= 400 && error.status < 600) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'El registro ya existe.' });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'La categoría, usuario o registro relacionado no existe.' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo JSON no tiene un formato válido.' });
  }

  console.error(error);
  return res.status(500).json({ error: 'Error interno del servidor.' });
}
