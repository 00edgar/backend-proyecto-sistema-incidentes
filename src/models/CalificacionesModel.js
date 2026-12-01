import { pool } from '../config/db.js';
import { limpiarTexto } from '../utils/texto.js';

export default class CalificacionesModel {
  static async obtenerPorId(id) {
    const [filas] = await pool.execute(
      'SELECT id, respuesta_id, puntuacion, comentario, creado_en FROM calificacion WHERE id = ?',
      [id],
    );
    return filas[0] || null;
  }

  /**
   * Inserta la calificación solo si la respuesta pertenece a la consulta indicada.
   * Devuelve el id creado o null.
   */
  static async crearParaConsulta(consultaId, datos) {
    const comentario = limpiarTexto(datos.comentario) || null;
    const [resultado] = await pool.execute(
      `INSERT INTO calificacion (respuesta_id, puntuacion, comentario)
       SELECT r.id, ?, ? FROM respuesta_ia r
       WHERE r.id = ? AND r.consulta_id = ?`,
      [datos.puntuacion, comentario, datos.respuesta_id, consultaId],
    );
    return resultado.affectedRows ? resultado.insertId : null;
  }
}
