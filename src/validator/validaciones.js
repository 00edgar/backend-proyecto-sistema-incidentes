import { body, query, param, validationResult } from 'express-validator';

const PRIORIDADES = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'];
const ESTADOS_INCIDENTE = ['ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO'];
const ESTADOS_ARTICULO = ['ACTIVO', 'INACTIVO'];

const textoValido = (value) => typeof value === 'string' && value.trim().length > 0;
const idValido = (value) => {
  const raw = typeof value === 'string'
    ? value
    : Number.isSafeInteger(value) && value > 0 ? String(value) : '';
  if (!/^[0-9]+$/.test(raw)) return false;
  const normalized = raw.replace(/^0+/, '');
  return normalized.length > 0
    && (normalized.length < 19
      || (normalized.length === 19 && normalized <= '9223372036854775807'));
};
const fechaValida = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ''))) return false;
  if (Number(String(value).slice(0, 4)) < 1000) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function validarId(value, nombre = 'id') {
  return idValido(value) ? [] : [`${nombre} debe ser un entero positivo.`];
}

export function validarCrearIncidente(body = {}) {
  const errors = [];
  if (!textoValido(body.titulo) || body.titulo.trim().length > 180) {
    errors.push('titulo es obligatorio y debe tener máximo 180 caracteres.');
  }
  if (!textoValido(body.descripcion)) errors.push('descripcion es obligatoria.');
  if (!idValido(body.categoria_id)) errors.push('categoria_id debe ser un entero positivo.');
  if (!idValido(body.usuario_id)) errors.push('usuario_id debe ser un entero positivo.');
  if (body.prioridad !== undefined && !PRIORIDADES.includes(body.prioridad)) {
    errors.push(`prioridad debe ser uno de: ${PRIORIDADES.join(', ')}.`);
  }
  if (body.estado !== undefined && !ESTADOS_INCIDENTE.includes(body.estado)) {
    errors.push(`estado debe ser uno de: ${ESTADOS_INCIDENTE.join(', ')}.`);
  }
  return errors;
}

export function validarCambioEstado(body = {}) {
  return ESTADOS_INCIDENTE.includes(body.estado)
    ? []
    : [`estado debe ser uno de: ${ESTADOS_INCIDENTE.join(', ')}.`];
}

export function validarFiltrosIncidente(query = {}) {
  const errors = [];
  if (query.estado && !ESTADOS_INCIDENTE.includes(query.estado)) {
    errors.push(`estado debe ser uno de: ${ESTADOS_INCIDENTE.join(', ')}.`);
  }
  if (query.prioridad && !PRIORIDADES.includes(query.prioridad)) {
    errors.push(`prioridad debe ser uno de: ${PRIORIDADES.join(', ')}.`);
  }
  for (const field of ['categoria_id', 'usuario_id']) {
    if (query[field] !== undefined && !idValido(query[field])) {
      errors.push(`${field} debe ser un entero positivo.`);
    }
  }
  for (const field of ['desde', 'hasta']) {
    if (query[field] !== undefined && !fechaValida(query[field])) {
      errors.push(`${field} debe tener formato YYYY-MM-DD.`);
    }
  }
  if (query.desde && query.hasta && query.desde > query.hasta) {
    errors.push('desde no puede ser posterior a hasta.');
  }
  for (const field of ['page', 'limit']) {
    if (query[field] !== undefined
      && (!/^\d+$/.test(query[field]) || !Number.isSafeInteger(Number(query[field])) || Number(query[field]) < 1
        || (field === 'limit' && Number(query[field]) > 100))) {
      errors.push(`${field} debe ser un entero positivo${field === 'limit' ? ' no mayor a 100' : ''}.`);
    }
  }
  return errors;
}

export function validarFiltrosArticulo(query = {}) {
  const errors = [];
  if (query.estado !== undefined && !ESTADOS_ARTICULO.includes(query.estado)) {
    errors.push(`estado debe ser uno de: ${ESTADOS_ARTICULO.join(', ')}.`);
  }
  if (query.verificado !== undefined && !['true', 'false'].includes(query.verificado)) {
    errors.push('verificado debe ser true o false.');
  }
  return errors;
}

export function validarArticulo(body = {}, parcial = false) {
  const errors = [];
  for (const field of ['titulo', 'problema', 'sintomas', 'causa', 'solucion']) {
    if ((!parcial || body[field] !== undefined) && !textoValido(body[field])) {
      errors.push(`${field} es obligatorio.`);
    }
  }
  if (typeof body.titulo === 'string' && body.titulo.trim().length > 200) {
    errors.push('titulo debe tener máximo 200 caracteres.');
  }
  if (body.estado !== undefined && !ESTADOS_ARTICULO.includes(body.estado)) {
    errors.push(`estado debe ser uno de: ${ESTADOS_ARTICULO.join(', ')}.`);
  }
  if (body.verificado !== undefined && typeof body.verificado !== 'boolean') {
    errors.push('verificado debe ser booleano.');
  }
  if (parcial && body.estado === undefined && body.verificado === undefined) {
    errors.push('Debe indicar estado o verificado.');
  }
  return errors;
}

export function validarConsultaIa(body = {}) {
  return textoValido(body.pregunta) ? [] : ['pregunta es obligatoria.'];
}

export function validarCalificacion(body = {}) {
  const errors = [];
  if (!idValido(body.respuesta_id)) errors.push('respuesta_id debe ser un entero positivo.');
  if (!Number.isInteger(body.puntuacion) || body.puntuacion < 1 || body.puntuacion > 5) {
    errors.push('puntuacion debe ser un entero entre 1 y 5.');
  }
  if (body.comentario !== undefined && body.comentario !== null
    && (typeof body.comentario !== 'string' || body.comentario.length > 500)) {
    errors.push('comentario debe ser texto de máximo 500 caracteres.');
  }
  return errors;
}

function reportarErrores(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      error: 'Validación fallida.',
      detalles: result.array().map((item) => item.msg),
    });
  }
  return next();
}

function validarUbicacion(validator, regla, source) {
  return [
    validator().custom((value, { req }) => {
      const input = req[source] && typeof req[source] === 'object' && !Array.isArray(req[source])
        ? req[source]
        : {};
      const errors = regla(input);
      if (errors.length) throw new Error(errors.join(' '));
      return true;
    }),
    reportarErrores,
  ];
}

const validarParametro = (nombre) => param(nombre).custom((value) => {
  const errors = validarId(value, nombre);
  if (errors.length) throw new Error(errors[0]);
  return true;
});

export const validarIdRuta = [
  param('id').if((value, { req }) => req.params.id !== undefined).custom((value) => {
    const errors = validarId(value);
    if (errors.length) throw new Error(errors[0]);
    return true;
  }),
  reportarErrores,
];
export const validarIdIncidente = [validarParametro('incidenteId'), reportarErrores];
export const validarIdConsulta = [validarParametro('consultaId'), reportarErrores];
export const validarListaIncidentes = validarUbicacion(query, validarFiltrosIncidente, 'query');
export const validarListaArticulos = validarUbicacion(query, validarFiltrosArticulo, 'query');
export const validarNuevoIncidente = validarUbicacion(body, validarCrearIncidente, 'body');
export const validarEstadoIncidente = validarUbicacion(body, validarCambioEstado, 'body');
export const validarNuevoArticulo = validarUbicacion(body, validarArticulo, 'body');
export const validarActualizacionArticulo = validarUbicacion(body, (input) => validarArticulo(input, true), 'body');
export const validarNuevaConsultaIa = validarUbicacion(body, validarConsultaIa, 'body');
export const validarNuevaCalificacion = validarUbicacion(body, validarCalificacion, 'body');
