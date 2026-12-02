import * as catalogosService from '../services/catalogosService.js';

export async function listarCategorias(req, res) {
  res.json({ data: await catalogosService.listarCategorias() });
}

export async function listarUsuarios(req, res) {
  res.json({ data: await catalogosService.listarUsuarios() });
}
