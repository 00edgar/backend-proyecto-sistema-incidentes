import ArticulosConocimientoModel from '../models/ArticulosConocimientoModel.js';
import HttpError from '../utils/HttpError.js';

export async function listarArticulos(query) {
  return ArticulosConocimientoModel.listar(query);
}

export async function obtenerArticulo(id) {
  const articulo = await ArticulosConocimientoModel.obtenerPorId(id);
  if (!articulo) throw new HttpError(404, 'Artículo no encontrado.');
  return articulo;
}

export async function crearArticulo(data) {
  const articulo = new ArticulosConocimientoModel(data);
  const result = await articulo.guardar();
  return obtenerArticulo(result.id);
}

export async function actualizarArticulo(id, data) {
  const actualizado = await ArticulosConocimientoModel.actualizarCompleto(id, data);
  if (!actualizado) throw new HttpError(404, 'Artículo no encontrado.');
  return obtenerArticulo(id);
}

export async function actualizarEstadoArticulo(id, data) {
  const actualizado = await ArticulosConocimientoModel.actualizarEstado(id, data);
  if (!actualizado) throw new HttpError(404, 'Artículo no encontrado.');
  return obtenerArticulo(id);
}
