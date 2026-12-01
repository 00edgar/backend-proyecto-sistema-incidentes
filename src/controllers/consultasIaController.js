import * as consultasIaService from '../services/consultasIaService.js';

export async function calificar(req, res) {
  const calificacion = await consultasIaService.crearCalificacion(req.params.consultaId, req.body);
  res.status(201).json({ data: calificacion });
}
