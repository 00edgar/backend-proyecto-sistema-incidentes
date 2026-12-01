import IncidentesModel from '../models/IncidentesModel.js';
import HttpError from '../utils/HttpError.js';

export async function listarIncidentes(filtros) {
  const { filas, total, pagina, limite } = await IncidentesModel.listar(filtros);
  return {
    incidentes: filas,
    // Las claves siguen los nombres de los parámetros de consulta (page, limit).
    paginacion: { page: pagina, limit: limite, total, total_pages: Math.ceil(total / limite) },
  };
}

export async function obtenerIncidente(id) {
  const incidente = await IncidentesModel.obtenerPorId(id);
  if (!incidente) throw new HttpError(404, 'Incidente no encontrado.');
  return incidente;
}

export async function crearIncidente(datos) {
  const id = await new IncidentesModel(datos).guardar();
  return obtenerIncidente(id);
}

export async function actualizarEstadoIncidente(id, estado) {
  const actualizado = await IncidentesModel.actualizarEstado(id, estado);
  if (!actualizado) throw new HttpError(404, 'Incidente no encontrado.');
  return actualizado;
}
