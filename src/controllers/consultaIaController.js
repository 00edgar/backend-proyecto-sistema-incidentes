import pool from '../config/db.js';
import ConsultaIaCrearDTO from '../dtos/ConsultaIaCrearDTO.js';
import ConsultaIaObtenerDTO from '../dtos/ConsultaIaObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, incidente_id, pregunta, fecha_consulta, estado';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM consulta_ia`);
    return res.status(200).json(filas.map((fila) => new ConsultaIaObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'consultas');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM consulta_ia WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la consulta.' });
    }

    return res.status(200).json(new ConsultaIaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'la consulta');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, ConsultaIaCrearDTO, ['incidente_id', 'pregunta']);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO consulta_ia (incidente_id, pregunta, estado) VALUES (?, ?, ?)',
      [datos.incidente_id, datos.pregunta, datos.estado],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM consulta_ia WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new ConsultaIaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'la consulta');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, ConsultaIaCrearDTO, ['incidente_id', 'pregunta']);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE consulta_ia SET incidente_id = ?, pregunta = ?, estado = ? WHERE id = ?',
      [datos.incidente_id, datos.pregunta, datos.estado, id],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM consulta_ia WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la consulta.' });
    }

    return res.status(200).json(new ConsultaIaObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'la consulta');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM consulta_ia WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro la consulta.' });
    }

    return res.status(200).json({ mensaje: 'Consulta eliminada correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'la consulta');
  }
}
