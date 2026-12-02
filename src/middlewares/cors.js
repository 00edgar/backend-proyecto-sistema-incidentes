import { leerOrigenesCors } from '../config/entorno.js';

const METODOS_PERMITIDOS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'OPTIONS']);
const ENCABEZADOS_PERMITIDOS = new Set(['content-type', 'x-api-key']);

export function crearMiddlewareCors(origenes = leerOrigenesCors()) {
  const permitidos = new Set(origenes);

  return (req, res, next) => {
    const origen = req.get('Origin');
    if (!origen) return next();
    if (!permitidos.has(origen)) {
      return res.status(403).json({ error: 'El origen no está permitido.' });
    }

    res.set('Access-Control-Allow-Origin', origen);
    res.vary('Origin');

    if (req.method !== 'OPTIONS') return next();

    const metodoSolicitado = req.get('Access-Control-Request-Method')?.toUpperCase();
    const encabezadosSolicitados = (req.get('Access-Control-Request-Headers') || '')
      .split(',')
      .map((encabezado) => encabezado.trim().toLowerCase())
      .filter(Boolean);

    if (
      (metodoSolicitado && !METODOS_PERMITIDOS.has(metodoSolicitado)) ||
      encabezadosSolicitados.some((encabezado) => !ENCABEZADOS_PERMITIDOS.has(encabezado))
    ) {
      return res.status(403).json({ error: 'La solicitud CORS pide un método o encabezado no permitido.' });
    }

    res.set('Access-Control-Allow-Methods', [...METODOS_PERMITIDOS].join(', '));
    res.set('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
    res.set('Access-Control-Max-Age', '600');
    return res.status(204).end();
  };
}
