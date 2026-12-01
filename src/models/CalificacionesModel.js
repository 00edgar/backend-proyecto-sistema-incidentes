import { pool } from '../config/db.js';

export default class CalificacionesModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.respuesta_id = data.respuesta_id;
        this.puntuacion = data.puntuacion;
        this.comentario = data.comentario ?? null;
        this.creado_en = data.creado_en ?? null;
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO calificacion (respuesta_id, puntuacion, comentario) VALUES (?, ?, ?)',
            [this.respuesta_id, this.puntuacion, this.comentario]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Calificación registrada exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, respuesta_id, puntuacion, comentario, creado_en FROM calificacion ORDER BY creado_en DESC, id DESC'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, respuesta_id, puntuacion, comentario, creado_en FROM calificacion WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    static async crearParaConsulta(consultaId, data) {
        const [result] = await pool.execute(
            `INSERT INTO calificacion (respuesta_id, puntuacion, comentario)
             SELECT r.id, ?, ? FROM respuesta_ia r
             WHERE r.id = ? AND r.consulta_id = ?`,
            [data.puntuacion, data.comentario ?? null, data.respuesta_id, consultaId]
        );
        return result.affectedRows ? result.insertId : null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE calificacion SET respuesta_id = ?, puntuacion = ?, comentario = ? WHERE id = ?',
            [this.respuesta_id, this.puntuacion, this.comentario, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Calificación actualizada exitosamente' : 'Calificación no encontrada',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM calificacion WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Calificación eliminada exitosamente' : 'Calificación no encontrada',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            respuesta_id: this.respuesta_id,
            puntuacion: this.puntuacion,
            comentario: this.comentario,
            creado_en: this.creado_en,
        };
    }
}
