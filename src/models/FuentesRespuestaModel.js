import { pool } from '../config/db.js';

export default class FuentesRespuestaModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.respuesta_id = data.respuesta_id;
        this.articulo_id = data.articulo_id;
        this.similitud = data.similitud;
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO fuente_respuesta (respuesta_id, articulo_id, similitud) VALUES (?, ?, ?)',
            [this.respuesta_id, this.articulo_id, this.similitud]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Fuente registrada exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, respuesta_id, articulo_id, similitud FROM fuente_respuesta ORDER BY id'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, respuesta_id, articulo_id, similitud FROM fuente_respuesta WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE fuente_respuesta SET respuesta_id = ?, articulo_id = ?, similitud = ? WHERE id = ?',
            [this.respuesta_id, this.articulo_id, this.similitud, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Fuente actualizada exitosamente' : 'Fuente no encontrada',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM fuente_respuesta WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Fuente eliminada exitosamente' : 'Fuente no encontrada',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            respuesta_id: this.respuesta_id,
            articulo_id: this.articulo_id,
            similitud: this.similitud,
        };
    }
}
