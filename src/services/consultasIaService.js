import IncidentesModel from '../models/IncidentesModel.js';
import ConsultasIaModel from '../models/ConsultasIaModel.js';
import CalificacionesModel from '../models/CalificacionesModel.js';
import HttpError from '../utils/HttpError.js';

/** Convierte las filas planas del LEFT JOIN en consultas → respuestas → calificaciones. */
function agruparHistorial(filas) {
  const consultas = new Map();

  for (const fila of filas) {
    if (!consultas.has(fila.consulta_id)) {
      consultas.set(fila.consulta_id, {
        id: fila.consulta_id,
        incidente_id: fila.incidente_id,
        pregunta: fila.pregunta,
        fecha_consulta: fila.fecha_consulta,
        estado: fila.estado_consulta,
        respuestas: new Map(),
      });
    }
    if (fila.respuesta_id === null) continue;

    const consulta = consultas.get(fila.consulta_id);
    if (!consulta.respuestas.has(fila.respuesta_id)) {
      consulta.respuestas.set(fila.respuesta_id, {
        id: fila.respuesta_id,
        respuesta: fila.respuesta,
        fecha_respuesta: fila.fecha_respuesta,
        calificaciones: [],
      });
    }
    if (fila.calificacion_id !== null) {
      consulta.respuestas.get(fila.respuesta_id).calificaciones.push({
        id: fila.calificacion_id,
        puntuacion: fila.puntuacion,
        comentario: fila.comentario,
        creado_en: fila.calificada_en,
      });
    }
  }

  return [...consultas.values()].map((consulta) => ({
    ...consulta,
    respuestas: [...consulta.respuestas.values()],
  }));
}

export async function obtenerHistorial(incidenteId) {
  if (!(await IncidentesModel.existe(incidenteId))) {
    throw new HttpError(404, 'Incidente no encontrado.');
  }
  return agruparHistorial(await ConsultasIaModel.obtenerHistorialPorIncidente(incidenteId));
}

export async function crearConsulta(incidenteId, pregunta) {
  const id = await ConsultasIaModel.crearParaIncidente(incidenteId, pregunta);
  if (!id) throw new HttpError(404, 'Incidente no encontrado.');
  return ConsultasIaModel.obtenerPorId(id);
}

export async function crearCalificacion(consultaId, datos) {
  const id = await CalificacionesModel.crearParaConsulta(consultaId, datos);
  if (!id) throw new HttpError(404, 'No se encontró esa respuesta dentro de la consulta indicada.');
  return CalificacionesModel.obtenerPorId(id);
}
