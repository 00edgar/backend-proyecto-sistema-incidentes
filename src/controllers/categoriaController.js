import pool from '../config/db.js';
import CategoriaCrearDTO from '../dtos/CategoriaCrearDTO.js';
import CategoriaObtenerDTO from '../dtos/CategoriaObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, nombre, descripcion';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM categoria`);
    return res.status(200).json(filas.map((fila) => new CategoriaObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'categorias');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM categoria WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la categoria.' });
    }

    return res.status(200).json(new CategoriaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'la categoria');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, CategoriaCrearDTO, ['nombre']);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO categoria (nombre, descripcion) VALUES (?, ?)',
      [datos.nombre, datos.descripcion],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM categoria WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new CategoriaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'la categoria');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, CategoriaCrearDTO, ['nombre']);
  if (datos === null) return;

  try {
    await pool.execute('UPDATE categoria SET nombre = ?, descripcion = ? WHERE id = ?', [
      datos.nombre,
      datos.descripcion,
      id,
    ]);
    const [filas] = await pool.execute(`SELECT ${campos} FROM categoria WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la categoria.' });
    }

    return res.status(200).json(new CategoriaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la categoria');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM categoria WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la categoria.' });
    }

    return res.status(200).json({ mensaje: 'Categoria eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la categoria');
  }
}
