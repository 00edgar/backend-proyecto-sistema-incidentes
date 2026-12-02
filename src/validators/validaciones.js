import { param, validationResult } from 'express-validator';

export const PRIORIDADES = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'];
export const ESTADOS_INCIDENTE = ['ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO'];
export const ESTADOS_ARTICULO = ['ACTIVO', 'INACTIVO'];

const BIGINT_MAXIMO = '9223372036854775807';
const LIMITE_MAXIMO = 100;
// Columnas TEXT de MySQL: 65 535 bytes como máximo.
export const BYTES_MAXIMOS_TEXT = 65535;
const CAMPOS_ARTICULO = ['titulo', 'problema', 'sintomas', 'causa', 'solucion'];
const CAMPOS_ESTADO_ARTICULO = ['estado', 'verificado'];

const textoValido = (valor) => typeof valor === 'string' && valor.trim().length > 0;
const cabeEnText = (valor) =>
  typeof valor !== 'string' || Buffer.byteLength(valor.trim(), 'utf8') <= BYTES_MAXIMOS_TEXT;
const mensajeText = (campo) => `${campo} excede el máximo de ${BYTES_MAXIMOS_TEXT} bytes.`;

/** Acepta enteros positivos (número o texto) dentro del rango de BIGINT de MySQL. */
const idValido = (valor) => {
  const texto = typeof valor === 'string' ? valor : Number.isSafeInteger(valor) && valor > 0 ? String(valor) : '';
  if (!/^[0-9]+$/.test(texto)) return false;
  const normalizado = texto.replace(/^0+/, '');
  return (
    normalizado.length > 0 &&
    (normalizado.length < BIGINT_MAXIMO.length ||
      (normalizado.length === BIGINT_MAXIMO.length && normalizado <= BIGINT_MAXIMO))
  );
};

/**
 * Fecha real con formato YYYY-MM-DD entre 1000-01-01 y 9998-12-31 (rechaza, por ejemplo, 2026-02-30).
 * El tope es 9998 porque el filtro `hasta` suma un día y DATETIME termina en 9999-12-31.
 */
const fechaValida = (valor) => {
  const texto = String(valor ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || Number(texto.slice(0, 4)) < 1000 || Number(texto.slice(0, 4)) > 9998)
    return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
};

const enteroPositivoTexto = (valor) => /^\d+$/.test(valor) && Number.isSafeInteger(Number(valor)) && Number(valor) >= 1;

const mensajeEnum = (campo, valores) => `${campo} debe ser uno de: ${valores.join(', ')}.`;

export function validarId(valor, nombre = 'id') {
  return idValido(valor) ? [] : [`${nombre} debe ser un entero positivo.`];
}

export function validarCrearIncidente(cuerpo = {}) {
  const errores = [];
  if (!textoValido(cuerpo.titulo) || cuerpo.titulo.trim().length > 180) {
    errores.push('titulo es obligatorio y debe tener máximo 180 caracteres.');
  }
  if (!textoValido(cuerpo.descripcion)) errores.push('descripcion es obligatoria.');
  else if (!cabeEnText(cuerpo.descripcion)) errores.push(mensajeText('descripcion'));
  if (!idValido(cuerpo.categoria_id)) errores.push('categoria_id debe ser un entero positivo.');
  if (!idValido(cuerpo.usuario_id)) errores.push('usuario_id debe ser un entero positivo.');
  if (cuerpo.prioridad !== undefined && !PRIORIDADES.includes(cuerpo.prioridad)) {
    errores.push(mensajeEnum('prioridad', PRIORIDADES));
  }
  if (cuerpo.estado !== undefined && !ESTADOS_INCIDENTE.includes(cuerpo.estado)) {
    errores.push(mensajeEnum('estado', ESTADOS_INCIDENTE));
  }
  return errores;
}

export function validarCambioEstadoIncidente(cuerpo = {}) {
  return ESTADOS_INCIDENTE.includes(cuerpo.estado) ? [] : [mensajeEnum('estado', ESTADOS_INCIDENTE)];
}

export function validarFiltrosIncidente(consulta = {}) {
  const errores = [];
  if (consulta.estado !== undefined && !ESTADOS_INCIDENTE.includes(consulta.estado)) {
    errores.push(mensajeEnum('estado', ESTADOS_INCIDENTE));
  }
  if (consulta.prioridad !== undefined && !PRIORIDADES.includes(consulta.prioridad)) {
    errores.push(mensajeEnum('prioridad', PRIORIDADES));
  }
  for (const campo of ['categoria_id', 'usuario_id']) {
    if (consulta[campo] !== undefined && !idValido(consulta[campo])) {
      errores.push(`${campo} debe ser un entero positivo.`);
    }
  }
  for (const campo of ['desde', 'hasta']) {
    if (consulta[campo] !== undefined && !fechaValida(consulta[campo])) {
      errores.push(`${campo} debe ser una fecha válida (YYYY-MM-DD) entre 1000-01-01 y 9998-12-31.`);
    }
  }
  if (fechaValida(consulta.desde) && fechaValida(consulta.hasta) && consulta.desde > consulta.hasta) {
    errores.push('desde no puede ser posterior a hasta.');
  }
  if (consulta.page !== undefined && !enteroPositivoTexto(consulta.page)) {
    errores.push('page debe ser un entero positivo.');
  }
  if (
    consulta.limit !== undefined &&
    (!enteroPositivoTexto(consulta.limit) || Number(consulta.limit) > LIMITE_MAXIMO)
  ) {
    errores.push(`limit debe ser un entero positivo no mayor a ${LIMITE_MAXIMO}.`);
  }
  return errores;
}

export function validarFiltrosArticulo(consulta = {}) {
  const errores = [];
  if (consulta.estado !== undefined && !ESTADOS_ARTICULO.includes(consulta.estado)) {
    errores.push(mensajeEnum('estado', ESTADOS_ARTICULO));
  }
  if (consulta.verificado !== undefined && !['true', 'false'].includes(consulta.verificado)) {
    errores.push('verificado debe ser true o false.');
  }
  return errores;
}

export function validarFiltrosIndicador(consulta = {}) {
  const errores = [];
  const permitidos = new Set(['desde', 'hasta', 'categoria_id', 'prioridad']);
  const desconocidos = Object.keys(consulta).filter((campo) => !permitidos.has(campo));

  if (desconocidos.length) {
    errores.push(`Filtros no permitidos: ${desconocidos.join(', ')}.`);
  }
  if (consulta.prioridad !== undefined && !PRIORIDADES.includes(consulta.prioridad)) {
    errores.push(mensajeEnum('prioridad', PRIORIDADES));
  }
  if (consulta.categoria_id !== undefined && !idValido(consulta.categoria_id)) {
    errores.push('categoria_id debe ser un entero positivo.');
  }
  for (const campo of ['desde', 'hasta']) {
    if (consulta[campo] !== undefined && !fechaValida(consulta[campo])) {
      errores.push(`${campo} debe ser una fecha válida (YYYY-MM-DD) entre 1000-01-01 y 9998-12-31.`);
    }
  }
  if (fechaValida(consulta.desde) && fechaValida(consulta.hasta) && consulta.desde > consulta.hasta) {
    errores.push('desde no puede ser posterior a hasta.');
  }
  return errores;
}

export function validarArticulo(cuerpo = {}) {
  const errores = [];
  for (const campo of CAMPOS_ARTICULO) {
    if (!textoValido(cuerpo[campo])) errores.push(`${campo} es obligatorio.`);
    else if (campo !== 'titulo' && !cabeEnText(cuerpo[campo])) errores.push(mensajeText(campo));
  }
  if (typeof cuerpo.titulo === 'string' && cuerpo.titulo.trim().length > 200) {
    errores.push('titulo debe tener máximo 200 caracteres.');
  }
  errores.push(...validarCamposEstadoArticulo(cuerpo));
  return errores;
}

/** PATCH /articulos/:id/estado: solo admite `estado` y `verificado`. */
export function validarCambioEstadoArticulo(cuerpo = {}) {
  const errores = [];
  const ajenos = Object.keys(cuerpo).filter((campo) => !CAMPOS_ESTADO_ARTICULO.includes(campo));
  if (ajenos.length) {
    errores.push(`Solo se permiten estado y verificado; sobran: ${ajenos.join(', ')}.`);
  }
  if (cuerpo.estado === undefined && cuerpo.verificado === undefined) {
    errores.push('Debe indicar estado o verificado.');
  }
  errores.push(...validarCamposEstadoArticulo(cuerpo));
  return errores;
}

function validarCamposEstadoArticulo(cuerpo) {
  const errores = [];
  if (cuerpo.estado !== undefined && !ESTADOS_ARTICULO.includes(cuerpo.estado)) {
    errores.push(mensajeEnum('estado', ESTADOS_ARTICULO));
  }
  if (cuerpo.verificado !== undefined && typeof cuerpo.verificado !== 'boolean') {
    errores.push('verificado debe ser booleano.');
  }
  return errores;
}

export function validarConsultaIa(cuerpo = {}) {
  if (!textoValido(cuerpo.pregunta)) return ['pregunta es obligatoria.'];
  return cabeEnText(cuerpo.pregunta) ? [] : [mensajeText('pregunta')];
}

export function validarCalificacion(cuerpo = {}) {
  const errores = [];
  if (!idValido(cuerpo.respuesta_id)) errores.push('respuesta_id debe ser un entero positivo.');
  if (!Number.isInteger(cuerpo.puntuacion) || cuerpo.puntuacion < 1 || cuerpo.puntuacion > 5) {
    errores.push('puntuacion debe ser un entero entre 1 y 5.');
  }
  if (
    cuerpo.comentario !== undefined &&
    cuerpo.comentario !== null &&
    (typeof cuerpo.comentario !== 'string' || cuerpo.comentario.trim().length > 500)
  ) {
    errores.push('comentario debe ser texto de máximo 500 caracteres.');
  }
  return errores;
}

function responderValidacion(res, detalles) {
  return res.status(400).json({ error: 'Validación fallida.', detalles });
}

/** Ejecuta una regla sobre req.body o req.query y responde 400 con un detalle por error. */
function validarEntrada(regla, origen) {
  return (req, res, next) => {
    const entrada = req[origen];
    const objeto = entrada && typeof entrada === 'object' && !Array.isArray(entrada) ? entrada : {};
    const errores = regla(objeto);
    return errores.length ? responderValidacion(res, errores) : next();
  };
}

function reportarErroresParametros(req, res, next) {
  const resultado = validationResult(req);
  if (!resultado.isEmpty()) {
    return responderValidacion(
      res,
      resultado.array().map((item) => item.msg),
    );
  }
  return next();
}

const validarParametro = (nombre) => [
  param(nombre).custom((valor) => {
    const errores = validarId(valor, nombre);
    if (errores.length) throw new Error(errores[0]);
    return true;
  }),
  reportarErroresParametros,
];

export const validarIdRuta = validarParametro('id');
export const validarIdIncidente = validarParametro('incidenteId');
export const validarIdConsulta = validarParametro('consultaId');
export const validarListaIncidentes = validarEntrada(validarFiltrosIncidente, 'query');
export const validarListaArticulos = validarEntrada(validarFiltrosArticulo, 'query');
export const validarListaIndicadores = validarEntrada(validarFiltrosIndicador, 'query');
export const validarNuevoIncidente = validarEntrada(validarCrearIncidente, 'body');
export const validarEstadoIncidente = validarEntrada(validarCambioEstadoIncidente, 'body');
export const validarNuevoArticulo = validarEntrada(validarArticulo, 'body');
export const validarEstadoArticulo = validarEntrada(validarCambioEstadoArticulo, 'body');
export const validarNuevaConsultaIa = validarEntrada(validarConsultaIa, 'body');
export const validarNuevaCalificacion = validarEntrada(validarCalificacion, 'body');
