import { pool } from '../config/db.js';
import { limpiarTexto } from '../utils/texto.js';

const COLUMNAS =
  'id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id';

const FILTROS_EXACTOS = ['estado', 'prioridad', 'categoria_id', 'usuario_id'];

function enteroPositivo(valor, predeterminado) {
  const numero = Number.parseInt(valor ?? predeterminado, 10);
  if (!Number.isSafeInteger(numero) || numero < 1) {
    throw new TypeError('La paginación debe usar enteros positivos.');
  }
  return numero;
}

function construirWhere(filtros) {
  const condiciones = [];
  const valores = [];

  for (const columna of FILTROS_EXACTOS) {
    if (filtros[columna] !== undefined) {
      condiciones.push(`${columna} = ?`);
      valores.push(filtros[columna]);
    }
  }
  if (filtros.desde) {
    condiciones.push('fecha_creacion >= ?');
    valores.push(`${filtros.desde} 00:00:00`);
  }
  if (filtros.hasta) {
    condiciones.push('fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
    valores.push(`${filtros.hasta} 00:00:00`);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  return { where, valores };
}

export default class IncidentesModel {
  constructor(datos) {
    this.id = datos.id ?? null;
    this.titulo = limpiarTexto(datos.titulo);
    this.descripcion = limpiarTexto(datos.descripcion);
    this.categoria_id = datos.categoria_id;
    this.prioridad = datos.prioridad ?? 'MEDIA';
    this.estado = datos.estado ?? 'ABIERTO';
    this.usuario_id = datos.usuario_id;
  }

  /** Inserta el incidente; si nace RESUELTO o CERRADO se asigna fecha_resolucion. */
  async guardar() {
    const [resultado] = await pool.execute(
      `INSERT INTO incidente (titulo, descripcion, categoria_id, prioridad, estado, fecha_resolucion, usuario_id)
       VALUES (?, ?, ?, ?, ?, IF(? IN ('RESUELTO', 'CERRADO'), CURRENT_TIMESTAMP, NULL), ?)`,
      [this.titulo, this.descripcion, this.categoria_id, this.prioridad, this.estado, this.estado, this.usuario_id],
    );
    this.id = resultado.insertId;
    return this.id;
  }

  /**
   * Devuelve una página de incidentes y el total que cumple los filtros.
   * LIMIT/OFFSET se interpolan como enteros ya validados: MySQL 8.0.22+ rechaza
   * esos valores como parámetros de una sentencia preparada.
   */
  static async listar(filtros = {}) {
    const pagina = enteroPositivo(filtros.page, '1');
    const limite = enteroPositivo(filtros.limit, '20');
    const desplazamiento = (pagina - 1) * limite;
    const { where, valores } = construirWhere(filtros);

    const [filas] = await pool.execute(
      `SELECT ${COLUMNAS} FROM incidente ${where}
       ORDER BY fecha_creacion DESC, id DESC
       LIMIT ${limite} OFFSET ${desplazamiento}`,
      valores,
    );
    const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM incidente ${where}`, valores);

    return { filas, total: Number(total), pagina, limite };
  }

  static async obtenerPorId(id) {
    const [filas] = await pool.execute(`SELECT ${COLUMNAS} FROM incidente WHERE id = ?`, [id]);
    return filas[0] || null;
  }

  static async existe(id) {
    const [filas] = await pool.execute('SELECT id FROM incidente WHERE id = ?', [id]);
    return filas.length > 0;
  }

  static async actualizarEstado(id, estado) {
    const [resultado] = await pool.execute(
      `UPDATE incidente
       SET estado = ?,
           fecha_resolucion = CASE
             WHEN ? IN ('RESUELTO', 'CERRADO') THEN COALESCE(fecha_resolucion, CURRENT_TIMESTAMP)
             ELSE NULL
           END
       WHERE id = ?`,
      [estado, estado, id],
    );
    if (resultado.affectedRows === 0 && !(await this.existe(id))) return null;
    return this.obtenerPorId(id);
  }
}
