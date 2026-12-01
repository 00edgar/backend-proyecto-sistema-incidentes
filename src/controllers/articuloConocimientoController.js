import ArticulosConocimientoModel from '../models/ArticulosConocimientoModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['titulo', 'problema', 'sintomas', 'causa', 'solucion'];
const noEncontrado = { mensaje: 'No se encontro el articulo.' };

const serializar = (fila) => new ArticulosConocimientoModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await ArticulosConocimientoModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'articulos');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await ArticulosConocimientoModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'el articulo');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, ArticulosConocimientoModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await ArticulosConocimientoModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'el articulo');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, ArticulosConocimientoModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await ArticulosConocimientoModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await ArticulosConocimientoModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'el articulo');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await ArticulosConocimientoModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Articulo eliminado correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'el articulo');
  }
}
