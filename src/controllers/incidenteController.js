import pool from '../config/db.js';
import IncidenteCrearDTO from '../dtos/IncidenteCrearDTO.js';
import IncidenteObtenerDTO from '../dtos/IncidenteObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM incidente`);
    return res.status(200).json(filas.map((fila) => new IncidenteObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'incidentes');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM incidente WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el incidente.' });
    }

    return res.status(200).json(new IncidenteObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'el incidente');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, IncidenteCrearDTO, [
    'titulo',
    'descripcion',
    'categoria_id',
    'usuario_id',
  ]);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO incidente (titulo, descripcion, categoria_id, prioridad, estado, usuario_id) VALUES (?, ?, ?, ?, ?, ?)',
      [
        datos.titulo,
        datos.descripcion,
        datos.categoria_id,
        datos.prioridad,
        datos.estado,
        datos.usuario_id,
      ],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM incidente WHERE id = ?`, [
      resultado.insertId,
    ]);

    return res.status(201).json(new IncidenteObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'el incidente');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, IncidenteCrearDTO, [
    'titulo',
    'descripcion',
    'categoria_id',
    'usuario_id',
  ]);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE incidente SET titulo = ?, descripcion = ?, categoria_id = ?, prioridad = ?, estado = ?, usuario_id = ? WHERE id = ?',
      [
        datos.titulo,
        datos.descripcion,
        datos.categoria_id,
        datos.prioridad,
        datos.estado,
        datos.usuario_id,
        id,
      ],
    );
    const [filas] = await pool.execute(`SELECT ${campos} FROM incidente WHERE id = ?`, [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el incidente.' });
    }

    return res.status(200).json(new IncidenteObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'el incidente');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute('DELETE FROM incidente WHERE id = ?', [id]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el incidente.' });
    }

    return res.status(200).json({ mensaje: 'Incidente eliminado correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'el incidente');
  }
}
