import ConsultasIaModel from '../models/ConsultasIaModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['incidente_id', 'pregunta'];
const noEncontrado = { mensaje: 'No se encontro la consulta.' };

const serializar = (fila) => new ConsultasIaModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await ConsultasIaModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'consultas');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await ConsultasIaModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'la consulta');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, ConsultasIaModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await ConsultasIaModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'la consulta');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, ConsultasIaModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await ConsultasIaModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await ConsultasIaModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la consulta');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await ConsultasIaModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Consulta eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la consulta');
  }
}
