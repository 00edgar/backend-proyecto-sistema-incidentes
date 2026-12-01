import IncidentesModel from '../models/IncidentesModel.js';
import HttpError from '../utils/HttpError.js';

export async function listarIncidentes(filtros) {
  return IncidentesModel.listar(filtros);
}

export async function obtenerIncidente(id) {
  const incidente = await IncidentesModel.obtenerPorId(id);
  if (!incidente) throw new HttpError(404, 'Incidente no encontrado.');
  return incidente;
}

export async function crearIncidente(data) {
  const incidente = new IncidentesModel(data);
  const result = await incidente.guardar();
  return obtenerIncidente(result.id);
}

export async function actualizarEstado(id, estado) {
  const actualizado = await IncidentesModel.actualizarEstado(id, estado);
  if (!actualizado) throw new HttpError(404, 'Incidente no encontrado.');
  return actualizado;
}
