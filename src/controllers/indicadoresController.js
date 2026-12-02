import * as indicadoresService from '../services/indicadoresService.js';

export async function obtener(req, res) {
  res.json({ data: await indicadoresService.obtenerIndicador(req.params.nombre, req.query) });
}
