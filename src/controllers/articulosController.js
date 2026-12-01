import * as articulosService from '../services/articulosService.js';

export async function listar(req, res) {
  res.json({ data: await articulosService.listarArticulos(req.query) });
}

export async function obtener(req, res) {
  res.json({ data: await articulosService.obtenerArticulo(req.params.id) });
}

export async function crear(req, res) {
  const articulo = await articulosService.crearArticulo(req.body);
  res.status(201).json({ data: articulo });
}

export async function actualizar(req, res) {
  res.json({ data: await articulosService.actualizarArticulo(req.params.id, req.body) });
}

export async function actualizarEstado(req, res) {
  res.json({ data: await articulosService.actualizarEstadoArticulo(req.params.id, req.body) });
}
