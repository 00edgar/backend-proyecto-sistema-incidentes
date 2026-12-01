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
