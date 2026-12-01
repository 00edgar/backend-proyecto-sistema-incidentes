import FuentesRespuestaModel from '../models/FuentesRespuestaModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['respuesta_id', 'articulo_id', 'similitud'];
const noEncontrado = { mensaje: 'No se encontro la fuente.' };

const serializar = (fila) => new FuentesRespuestaModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await FuentesRespuestaModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'fuentes');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await FuentesRespuestaModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'la fuente');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, FuentesRespuestaModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await FuentesRespuestaModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'la fuente');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, FuentesRespuestaModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await FuentesRespuestaModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await FuentesRespuestaModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la fuente');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await FuentesRespuestaModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Fuente eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la fuente');
  }
}
