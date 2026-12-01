import { pool } from '../config/db.js';

export default class RespuestasIaModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.consulta_id = data.consulta_id;
        this.respuesta = data.respuesta;
        this.fecha_respuesta = data.fecha_respuesta ?? null;
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO respuesta_ia (consulta_id, respuesta) VALUES (?, ?)',
            [this.consulta_id, this.respuesta]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Respuesta registrada exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, consulta_id, respuesta, fecha_respuesta FROM respuesta_ia ORDER BY fecha_respuesta DESC, id DESC'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, consulta_id, respuesta, fecha_respuesta FROM respuesta_ia WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE respuesta_ia SET consulta_id = ?, respuesta = ? WHERE id = ?',
            [this.consulta_id, this.respuesta, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Respuesta actualizada exitosamente' : 'Respuesta no encontrada',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM respuesta_ia WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Respuesta eliminada exitosamente' : 'Respuesta no encontrada',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            consulta_id: this.consulta_id,
            respuesta: this.respuesta,
            fecha_respuesta: this.fecha_respuesta,
        };
    }
}
