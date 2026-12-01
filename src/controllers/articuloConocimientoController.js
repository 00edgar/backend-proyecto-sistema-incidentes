import pool from '../config/db.js';
import ArticuloConocimientoCrearDTO from '../dtos/ArticuloConocimientoCrearDTO.js';
import ArticuloConocimientoObtenerDTO from '../dtos/ArticuloConocimientoObtenerDTO.js';
import { leerDatos, obtenerId, responderError } from './ayudaControladores.js';

const campos = 'id, titulo, problema, sintomas, causa, solucion, fecha_creacion, estado';

export async function listar(req, res) {
  try {
    const [filas] = await pool.execute(`SELECT ${campos} FROM articulo_conocimiento`);
    return res
      .status(200)
      .json(filas.map((fila) => new ArticuloConocimientoObtenerDTO(fila).data));
  } catch (error) {
    return responderError(res, error, 'listar', 'articulos');
  }
}

export async function obtenerPorId(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [filas] = await pool.execute(
      `SELECT ${campos} FROM articulo_conocimiento WHERE id = ?`,
      [id],
    );
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el articulo.' });
    }

    return res.status(200).json(new ArticuloConocimientoObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'obtener', 'el articulo');
  }
}

export async function crear(req, res) {
  const datos = leerDatos(req, res, ArticuloConocimientoCrearDTO, [
    'titulo',
    'problema',
    'sintomas',
    'causa',
    'solucion',
  ]);
  if (datos === null) return;

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO articulo_conocimiento (titulo, problema, sintomas, causa, solucion, estado) VALUES (?, ?, ?, ?, ?, ?)',
      [
        datos.titulo,
        datos.problema,
        datos.sintomas,
        datos.causa,
        datos.solucion,
        datos.estado,
      ],
    );
    const [filas] = await pool.execute(
      `SELECT ${campos} FROM articulo_conocimiento WHERE id = ?`,
      [resultado.insertId],
    );

    return res.status(201).json(new ArticuloConocimientoObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'crear', 'el articulo');
  }
}

export async function actualizar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  const datos = leerDatos(req, res, ArticuloConocimientoCrearDTO, [
    'titulo',
    'problema',
    'sintomas',
    'causa',
    'solucion',
  ]);
  if (datos === null) return;

  try {
    await pool.execute(
      'UPDATE articulo_conocimiento SET titulo = ?, problema = ?, sintomas = ?, causa = ?, solucion = ?, estado = ? WHERE id = ?',
      [
        datos.titulo,
        datos.problema,
        datos.sintomas,
        datos.causa,
        datos.solucion,
        datos.estado,
        id,
      ],
    );
    const [filas] = await pool.execute(
      `SELECT ${campos} FROM articulo_conocimiento WHERE id = ?`,
      [id],
    );
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el articulo.' });
    }

    return res.status(200).json(new ArticuloConocimientoObtenerDTO(filas[0]).data);
  } catch (error) {
    return responderError(res, error, 'actualizar', 'el articulo');
  }
}

export async function eliminar(req, res) {
  const id = obtenerId(req, res);
  if (id === null) return;

  try {
    const [resultado] = await pool.execute(
      'DELETE FROM articulo_conocimiento WHERE id = ?',
      [id],
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'No se encontro el articulo.' });
    }

    return res.status(200).json({ mensaje: 'Articulo eliminado correctamente.' });
  } catch (error) {
    return responderError(res, error, 'eliminar', 'el articulo');
  }
}
