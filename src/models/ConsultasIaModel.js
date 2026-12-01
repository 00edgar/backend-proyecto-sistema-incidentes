import { pool } from '../config/db.js';

export default class ConsultasIaModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.incidente_id = data.incidente_id;
        this.pregunta = data.pregunta;
        this.fecha_consulta = data.fecha_consulta ?? null;
        this.estado = data.estado ?? 'PENDIENTE';
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO consulta_ia (incidente_id, pregunta, estado) VALUES (?, ?, ?)',
            [this.incidente_id, this.pregunta, this.estado]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Consulta registrada exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, incidente_id, pregunta, fecha_consulta, estado FROM consulta_ia ORDER BY fecha_consulta DESC, id DESC'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, incidente_id, pregunta, fecha_consulta, estado FROM consulta_ia WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    static async existeIncidente(incidenteId) {
        const [rows] = await pool.execute('SELECT id FROM incidente WHERE id = ?', [incidenteId]);
        return rows.length > 0;
    }

    static async crearParaIncidente(incidenteId, pregunta) {
        const [result] = await pool.execute(
            'INSERT INTO consulta_ia (incidente_id, pregunta) SELECT id, ? FROM incidente WHERE id = ?',
            [pregunta.trim(), incidenteId]
        );
        return result.affectedRows ? result.insertId : null;
    }

    static async obtenerHistorialPorIncidente(incidenteId) {
        const [rows] = await pool.execute(
            `SELECT c.id AS consulta_id, c.incidente_id, c.pregunta, c.fecha_consulta, c.estado AS estado_consulta,
                    r.id AS respuesta_id, r.respuesta, r.fecha_respuesta,
                    ca.id AS calificacion_id, ca.puntuacion, ca.comentario, ca.creado_en AS calificada_en
             FROM consulta_ia c
             LEFT JOIN respuesta_ia r ON r.consulta_id = c.id
             LEFT JOIN calificacion ca ON ca.respuesta_id = r.id
             WHERE c.incidente_id = ?
             ORDER BY c.fecha_consulta DESC, c.id DESC, r.id, ca.id`,
            [incidenteId]
        );

        const consultas = new Map();
        for (const row of rows) {
            if (!consultas.has(row.consulta_id)) {
                consultas.set(row.consulta_id, {
                    id: row.consulta_id,
                    incidente_id: row.incidente_id,
                    pregunta: row.pregunta,
                    fecha_consulta: row.fecha_consulta,
                    estado: row.estado_consulta,
                    respuestas: [],
                });
            }
            if (row.respuesta_id === null) continue;

            const consulta = consultas.get(row.consulta_id);
            let respuesta = consulta.respuestas.find((item) => item.id === row.respuesta_id);
            if (!respuesta) {
                respuesta = {
                    id: row.respuesta_id,
                    respuesta: row.respuesta,
                    fecha_respuesta: row.fecha_respuesta,
                    calificaciones: [],
                };
                consulta.respuestas.push(respuesta);
            }
            if (row.calificacion_id !== null) {
                respuesta.calificaciones.push({
                    id: row.calificacion_id,
                    puntuacion: row.puntuacion,
                    comentario: row.comentario,
                    creado_en: row.calificada_en,
                });
            }
        }
        return [...consultas.values()];
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE consulta_ia SET incidente_id = ?, pregunta = ?, estado = ? WHERE id = ?',
            [this.incidente_id, this.pregunta, this.estado, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Consulta actualizada exitosamente' : 'Consulta no encontrada',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM consulta_ia WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Consulta eliminada exitosamente' : 'Consulta no encontrada',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            incidente_id: this.incidente_id,
            pregunta: this.pregunta,
            fecha_consulta: this.fecha_consulta,
            estado: this.estado,
        };
    }
}
