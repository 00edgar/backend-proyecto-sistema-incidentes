import CategoriasModel from '../models/CategoriasModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['nombre'];
const noEncontrado = { mensaje: 'No se encontro la categoria.' };

const serializar = (fila) => new CategoriasModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await CategoriasModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'categorias');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await CategoriasModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'la categoria');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, CategoriasModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await CategoriasModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'la categoria');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, CategoriasModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await CategoriasModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await CategoriasModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la categoria');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await CategoriasModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Categoria eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la categoria');
  }
}
