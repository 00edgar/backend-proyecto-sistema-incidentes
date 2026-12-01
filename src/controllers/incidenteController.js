import IncidentesModel from '../models/IncidentesModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['titulo', 'descripcion', 'categoria_id', 'usuario_id'];
const noEncontrado = { mensaje: 'No se encontro el incidente.' };

const serializar = (fila) => new IncidentesModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await IncidentesModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'incidentes');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await IncidentesModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'el incidente');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, IncidentesModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await IncidentesModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'el incidente');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, IncidentesModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await IncidentesModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await IncidentesModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'el incidente');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await IncidentesModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Incidente eliminado correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'el incidente');
  }
}
