import ConsultasIaModel from '../models/ConsultasIaModel.js';
import CalificacionesModel from '../models/CalificacionesModel.js';
import HttpError from '../utils/HttpError.js';

export async function obtenerHistorial(incidenteId) {
  const existe = await ConsultasIaModel.existeIncidente(incidenteId);
  if (!existe) throw new HttpError(404, 'Incidente no encontrado.');
  return ConsultasIaModel.obtenerHistorialPorIncidente(incidenteId);
}

export async function crearConsulta(incidenteId, pregunta) {
  const id = await ConsultasIaModel.crearParaIncidente(incidenteId, pregunta);
  if (!id) throw new HttpError(404, 'Incidente no encontrado.');
  return ConsultasIaModel.obtenerPorId(id);
}

export async function crearCalificacion(consultaId, data) {
  const id = await CalificacionesModel.crearParaConsulta(consultaId, data);
  if (!id) throw new HttpError(404, 'No se encontró esa respuesta dentro de la consulta indicada.');
  return CalificacionesModel.obtenerPorId(id);
}
