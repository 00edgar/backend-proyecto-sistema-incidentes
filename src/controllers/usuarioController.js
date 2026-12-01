import UsuariosModel from '../models/UsuariosModel.js';
import { construirModelo, obtenerId, responderError } from './ayudaControladores.js';

const camposObligatorios = ['nombre', 'correo', 'area'];
const noEncontrado = { mensaje: 'No se encontro el usuario.' };

const serializar = (fila) => new UsuariosModel(fila).obtenerDatos();

export async function listar(req, res) {
  try {
    const filas = await UsuariosModel.obtenerTodos();
    return res.status(200).json(filas.map(serializar));
  } catch (error) {
    return responderError(res, error, 'listar', 'usuarios');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const fila = await UsuariosModel.obtenerPorId(id);
    if (!fila) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'obtener', 'el usuario');
  }
}

export async function crear(req, res) {
  const modelo = construirModelo(req, res, UsuariosModel, camposObligatorios);
  if (modelo === null) return;

  try {
    await modelo.guardar();
    const fila = await UsuariosModel.obtenerPorId(modelo.id);

    return res.status(201).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'crear', 'el usuario');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const modelo = construirModelo(req, res, UsuariosModel, camposObligatorios);
  if (modelo === null) return;

  try {
    const existente = await UsuariosModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json(noEncontrado);
    }

    await modelo.actualizar(id);
    const fila = await UsuariosModel.obtenerPorId(id);

    return res.status(200).json(serializar(fila));
  } catch (error) {
    return responderError(res, error, 'actualizar', 'el usuario');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const resultado = await UsuariosModel.eliminar(id);
    if (!resultado.success) {
      return res.status(404).json(noEncontrado);
    }

    return res.status(200).json({ mensaje: 'Usuario eliminado correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'el usuario');
  }
}
