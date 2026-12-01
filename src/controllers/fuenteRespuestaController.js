import pool from '../config/db.js';
import FuenteRespuestaCrearDTO from '../dtos/FuenteRespuestaCrearDTO.js';
import FuenteRespuestaObtenerDTO from '../dtos/FuenteRespuestaObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, respuesta_id, articulo_id, similitud';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM fuente_respuesta`);
    return res.status(200).json(filas.map((fila) => new FuenteRespuestaObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'fuentes');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM fuente_respuesta WHERE id = ?`, [
      id,
    ]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la fuente.' });
    }

    return res.status(200).json(new FuenteRespuestaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'la fuente');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, FuenteRespuestaCrearDTO, [
    'respuesta_id',
    'articulo_id',
    'similitud',
  ]);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO fuente_respuesta (respuesta_id, articulo_id, similitud) VALUES (?, ?, ?)',
      [datos.respuesta_id, datos.articulo_id, datos.similitud],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM fuente_respuesta WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new FuenteRespuestaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'la fuente');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, FuenteRespuestaCrearDTO, [
    'respuesta_id',
    'articulo_id',
    'similitud',
  ]);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE fuente_respuesta SET respuesta_id = ?, articulo_id = ?, similitud = ? WHERE id = ?',
      [datos.respuesta_id, datos.articulo_id, datos.similitud, id],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM fuente_respuesta WHERE id = ?`, [
      id,
    ]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la fuente.' });
    }

    return res.status(200).json(new FuenteRespuestaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la fuente');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM fuente_respuesta WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la fuente.' });
    }

    return res.status(200).json({ mensaje: 'Fuente eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la fuente');
  }
}
