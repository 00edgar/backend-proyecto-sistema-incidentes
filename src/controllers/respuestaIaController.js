import RespuestasIaModel from '../models/RespuestasIaModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['consulta_id', 'respuesta'];
const noEncontrado = { mensaje: 'No se encontro la respuesta.' };

const serializar = (fila) => new RespuestasIaModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await RespuestasIaModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'respuestas');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await RespuestasIaModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'la respuesta');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, RespuestasIaModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await RespuestasIaModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'la respuesta');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, RespuestasIaModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await RespuestasIaModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await RespuestasIaModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la respuesta');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await RespuestasIaModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Respuesta eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la respuesta');
  }
}
