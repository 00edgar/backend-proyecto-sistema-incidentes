import CalificacionesModel from '../models/CalificacionesModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['respuesta_id', 'puntuacion'];
const noEncontrado = { mensaje: 'No se encontro la calificacion.' };

const serializar = (fila) => new CalificacionesModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await CalificacionesModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'calificaciones');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await CalificacionesModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'la calificacion');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, CalificacionesModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await CalificacionesModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'la calificacion');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, CalificacionesModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await CalificacionesModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await CalificacionesModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la calificacion');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await CalificacionesModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Calificacion eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la calificacion');
  }
}
