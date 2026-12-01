import pool from '../config/db.js';
import CalificacionCrearDTO from '../dtos/CalificacionCrearDTO.js';
import CalificacionObtenerDTO from '../dtos/CalificacionObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, respuesta_id, puntuacion, comentario, creado_en';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM calificacion`);
    return res.status(200).json(filas.map((fila) => new CalificacionObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'calificaciones');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM calificacion WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la calificacion.' });
    }

    return res.status(200).json(new CalificacionObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'la calificacion');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, CalificacionCrearDTO, ['respuesta_id', 'puntuacion']);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO calificacion (respuesta_id, puntuacion, comentario) VALUES (?, ?, ?)',
      [datos.respuesta_id, datos.puntuacion, datos.comentario],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM calificacion WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new CalificacionObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'la calificacion');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, CalificacionCrearDTO, ['respuesta_id', 'puntuacion']);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE calificacion SET respuesta_id = ?, puntuacion = ?, comentario = ? WHERE id = ?',
      [datos.respuesta_id, datos.puntuacion, datos.comentario, id],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM calificacion WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la calificacion.' });
    }

    return res.status(200).json(new CalificacionObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la calificacion');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM calificacion WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la calificacion.' });
    }

    return res.status(200).json({ mensaje: 'Calificacion eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la calificacion');
  }
}
