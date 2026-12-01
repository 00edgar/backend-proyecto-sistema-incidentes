import * as incidentesService from '../services/incidentesService.js';
import * as consultasIaService from '../services/consultasIaService.js';

export async function listar(req, res) {
  const { incidentes, paginacion } = await incidentesService.listarIncidentes(req.query);
  res.json({ data: incidentes, pagination: paginacion });
}

export async function obtener(req, res) {
  res.json({ data: await incidentesService.obtenerIncidente(req.params.id) });
}

export async function crear(req, res) {
  const incidente = await incidentesService.crearIncidente(req.body);
  res.status(201).json({ data: incidente });
}

export async function actualizarEstado(req, res) {
  res.json({ data: await incidentesService.actualizarEstadoIncidente(req.params.id, req.body.estado) });
}

export async function historialConsultas(req, res) {
  res.json({ data: await consultasIaService.obtenerHistorial(req.params.incidenteId) });
}

export async function crearConsulta(req, res) {
  const consulta = await consultasIaService.crearConsulta(req.params.incidenteId, req.body.pregunta);
  res.status(201).json({ data: consulta });
}
