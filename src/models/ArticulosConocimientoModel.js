import { pool } from '../config/db.js';

export default class ArticulosConocimientoModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.titulo = data.titulo;
        this.problema = data.problema;
        this.sintomas = data.sintomas;
        this.causa = data.causa;
        this.solucion = data.solucion;
        this.fecha_creacion = data.fecha_creacion ?? null;
        this.estado = data.estado ?? 'ACTIVO';
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO articulo_conocimiento (titulo, problema, sintomas, causa, solucion, estado) VALUES (?, ?, ?, ?, ?, ?)',
            [this.titulo, this.problema, this.sintomas, this.causa, this.solucion, this.estado]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Artículo registrado exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, titulo, problema, sintomas, causa, solucion, fecha_creacion, estado FROM articulo_conocimiento ORDER BY titulo'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, titulo, problema, sintomas, causa, solucion, fecha_creacion, estado FROM articulo_conocimiento WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE articulo_conocimiento SET titulo = ?, problema = ?, sintomas = ?, causa = ?, solucion = ?, estado = ? WHERE id = ?',
            [this.titulo, this.problema, this.sintomas, this.causa, this.solucion, this.estado, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Artículo actualizado exitosamente' : 'Artículo no encontrado',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM articulo_conocimiento WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Artículo eliminado exitosamente' : 'Artículo no encontrado',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            titulo: this.titulo,
            problema: this.problema,
            sintomas: this.sintomas,
            causa: this.causa,
            solucion: this.solucion,
            fecha_creacion: this.fecha_creacion,
            estado: this.estado,
        };
    }
}
