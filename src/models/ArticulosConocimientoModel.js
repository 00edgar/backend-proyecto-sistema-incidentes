import { pool } from '../config/db.js';
import { limpiarTexto } from '../utils/texto.js';

// MySQL guarda BOOLEAN como TINYINT(1); la API lo devuelve como true/false.
const aObjeto = (fila) => ({ ...fila, verificado: Boolean(fila.verificado) });

const COLUMNAS = 'id, titulo, problema, sintomas, causa, solucion, fecha_creacion, estado, verificado';

export default class ArticulosConocimientoModel {
  constructor(datos) {
    this.id = datos.id ?? null;
    this.titulo = limpiarTexto(datos.titulo);
    this.problema = limpiarTexto(datos.problema);
    this.sintomas = limpiarTexto(datos.sintomas);
    this.causa = limpiarTexto(datos.causa);
    this.solucion = limpiarTexto(datos.solucion);
    this.estado = datos.estado ?? 'ACTIVO';
    this.verificado = datos.verificado ?? false;
  }

  async guardar() {
    const [resultado] = await pool.execute(
      'INSERT INTO articulo_conocimiento (titulo, problema, sintomas, causa, solucion, estado, verificado) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [this.titulo, this.problema, this.sintomas, this.causa, this.solucion, this.estado, this.verificado],
    );
    this.id = resultado.insertId;
    return this.id;
  }

  /** Reemplaza todos los campos editables. Devuelve false si el artículo no existe. */
  async reemplazar(id) {
    const [resultado] = await pool.execute(
      `UPDATE articulo_conocimiento
       SET titulo = ?, problema = ?, sintomas = ?, causa = ?, solucion = ?, estado = ?, verificado = ?
       WHERE id = ?`,
      [this.titulo, this.problema, this.sintomas, this.causa, this.solucion, this.estado, this.verificado, id],
    );
    return resultado.affectedRows > 0 || ArticulosConocimientoModel.existe(id);
  }

  static async listar(filtros = {}) {
    const condiciones = [];
    const valores = [];
    if (filtros.estado) {
      condiciones.push('estado = ?');
      valores.push(filtros.estado);
    }
    if (filtros.verificado !== undefined) {
      condiciones.push('verificado = ?');
      valores.push(filtros.verificado === 'true');
    }
    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const [filas] = await pool.execute(
      `SELECT ${COLUMNAS} FROM articulo_conocimiento ${where} ORDER BY titulo`,
      valores,
    );
    return filas.map(aObjeto);
  }

  static async obtenerPorId(id) {
    const [filas] = await pool.execute(`SELECT ${COLUMNAS} FROM articulo_conocimiento WHERE id = ?`, [id]);
    return filas[0] ? aObjeto(filas[0]) : null;
  }

  static async existe(id) {
    const [filas] = await pool.execute('SELECT id FROM articulo_conocimiento WHERE id = ?', [id]);
    return filas.length > 0;
  }

  /** Actualiza solo `estado` y/o `verificado`. Devuelve false si el artículo no existe. */
  static async actualizarEstado(id, datos) {
    const campos = [];
    const valores = [];
    if (datos.estado !== undefined) {
      campos.push('estado = ?');
      valores.push(datos.estado);
    }
    if (datos.verificado !== undefined) {
      campos.push('verificado = ?');
      valores.push(datos.verificado);
    }
    if (campos.length === 0) return this.existe(id);

    const [resultado] = await pool.execute(`UPDATE articulo_conocimiento SET ${campos.join(', ')} WHERE id = ?`, [
      ...valores,
      id,
    ]);
    return resultado.affectedRows > 0 || this.existe(id);
  }
}
