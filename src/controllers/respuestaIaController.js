import pool from '../config/db.js';
import RespuestaIaCrearDTO from '../dtos/RespuestaIaCrearDTO.js';
import RespuestaIaObtenerDTO from '../dtos/RespuestaIaObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, consulta_id, respuesta, fecha_respuesta';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM respuesta_ia`);
    return res.status(200).json(filas.map((fila) => new RespuestaIaObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'respuestas');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM respuesta_ia WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la respuesta.' });
    }

    return res.status(200).json(new RespuestaIaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'la respuesta');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, RespuestaIaCrearDTO, ['consulta_id', 'respuesta']);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO respuesta_ia (consulta_id, respuesta) VALUES (?, ?)',
      [datos.consulta_id, datos.respuesta],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM respuesta_ia WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new RespuestaIaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'la respuesta');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, RespuestaIaCrearDTO, ['consulta_id', 'respuesta']);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE respuesta_ia SET consulta_id = ?, respuesta = ? WHERE id = ?',
      [datos.consulta_id, datos.respuesta, id],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM respuesta_ia WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la respuesta.' });
    }

    return res.status(200).json(new RespuestaIaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la respuesta');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM respuesta_ia WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la respuesta.' });
    }

    return res.status(200).json({ mensaje: 'Respuesta eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la respuesta');
  }
}
