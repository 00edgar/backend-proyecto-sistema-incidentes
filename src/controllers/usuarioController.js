import pool from '../config/db.js';
import UsuarioCrearDTO from '../dtos/UsuarioCrearDTO.js';
import UsuarioObtenerDTO from '../dtos/UsuarioObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, nombre, correo, area, creado_en';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM usuario`);
    return res.status(200).json(filas.map((fila) => new UsuarioObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'usuarios');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM usuario WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el usuario.' });
    }

    return res.status(200).json(new UsuarioObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'el usuario');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, UsuarioCrearDTO, ['nombre', 'correo', 'area']);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO usuario (nombre, correo, area) VALUES (?, ?, ?)',
      [datos.nombre, datos.correo, datos.area],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM usuario WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new UsuarioObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'el usuario');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, UsuarioCrearDTO, ['nombre', 'correo', 'area']);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE usuario SET nombre = ?, correo = ?, area = ? WHERE id = ?',
      [datos.nombre, datos.correo, datos.area, id],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM usuario WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el usuario.' });
    }

    return res.status(200).json(new UsuarioObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'el usuario');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM usuario WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el usuario.' });
    }

    return res.status(200).json({ mensaje: 'Usuario eliminado correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'el usuario');
  }
}
