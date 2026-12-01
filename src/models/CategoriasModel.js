import { pool } from '../config/db.js';

export default class CategoriasModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.nombre = data.nombre;
        this.descripcion = data.descripcion ?? null;
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO categoria (nombre, descripcion) VALUES (?, ?)',
            [this.nombre, this.descripcion]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Categoría registrada exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, nombre, descripcion FROM categoria ORDER BY nombre'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, nombre, descripcion FROM categoria WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE categoria SET nombre = ?, descripcion = ? WHERE id = ?',
            [this.nombre, this.descripcion, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Categoría actualizada exitosamente' : 'Categoría no encontrada',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM categoria WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Categoría eliminada exitosamente' : 'Categoría no encontrada',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            nombre: this.nombre,
            descripcion: this.descripcion,
        };
    }
}
