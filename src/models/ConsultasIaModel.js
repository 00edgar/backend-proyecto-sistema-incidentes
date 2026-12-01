import { pool } from '../config/db.js';
import { limpiarTexto } from '../utils/texto.js';

export default class ConsultasIaModel {
  static async obtenerPorId(id) {
    const [filas] = await pool.execute(
      'SELECT id, incidente_id, pregunta, fecha_consulta, estado FROM consulta_ia WHERE id = ?',
      [id],
    );
    return filas[0] || null;
  }

  /** Inserta la consulta solo si el incidente existe. Devuelve el id creado o null. */
  static async crearParaIncidente(incidenteId, pregunta) {
    const [resultado] = await pool.execute(
      'INSERT INTO consulta_ia (incidente_id, pregunta) SELECT id, ? FROM incidente WHERE id = ?',
      [limpiarTexto(pregunta), incidenteId],
    );
    return resultado.affectedRows ? resultado.insertId : null;
  }

  /** Filas planas de consultas con sus respuestas y calificaciones (LEFT JOIN). */
  static async obtenerHistorialPorIncidente(incidenteId) {
    const [filas] = await pool.execute(
      `SELECT c.id AS consulta_id, c.incidente_id, c.pregunta, c.fecha_consulta, c.estado AS estado_consulta,
              r.id AS respuesta_id, r.respuesta, r.fecha_respuesta,
              ca.id AS calificacion_id, ca.puntuacion, ca.comentario, ca.creado_en AS calificada_en
       FROM consulta_ia c
       LEFT JOIN respuesta_ia r ON r.consulta_id = c.id
       LEFT JOIN calificacion ca ON ca.respuesta_id = r.id
       WHERE c.incidente_id = ?
       ORDER BY c.fecha_consulta DESC, c.id DESC, r.id, ca.id`,
      [incidenteId],
    );
    return filas;
  }
}
