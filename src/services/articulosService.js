import ArticulosConocimientoModel from '../models/ArticulosConocimientoModel.js';
import HttpError from '../utils/HttpError.js';

export async function listarArticulos(filtros) {
  return ArticulosConocimientoModel.listar(filtros);
}

export async function obtenerArticulo(id) {
  const articulo = await ArticulosConocimientoModel.obtenerPorId(id);
  if (!articulo) throw new HttpError(404, 'Artículo no encontrado.');
  return articulo;
}

export async function crearArticulo(datos) {
  const id = await new ArticulosConocimientoModel(datos).guardar();
  return obtenerArticulo(id);
}

export async function actualizarArticulo(id, datos) {
  const existe = await new ArticulosConocimientoModel(datos).reemplazar(id);
  if (!existe) throw new HttpError(404, 'Artículo no encontrado.');
  return obtenerArticulo(id);
}

export async function actualizarEstadoArticulo(id, datos) {
  const existe = await ArticulosConocimientoModel.actualizarEstado(id, datos);
  if (!existe) throw new HttpError(404, 'Artículo no encontrado.');
  return obtenerArticulo(id);
}
