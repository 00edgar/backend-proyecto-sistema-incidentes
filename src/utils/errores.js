/**
 * Texto legible de un error. Cubre AggregateError (Node lo lanza con message vacío
 * cuando un host como localhost resuelve a ::1 y 127.0.0.1 y fallan ambas direcciones).
 */
export function describirError(error) {
  if (error?.message) return error.message;
  const internos = (error?.errors ?? []).map(describirError).filter(Boolean);
  if (internos.length) return internos.join('; ');
  return error?.code || String(error);
}
