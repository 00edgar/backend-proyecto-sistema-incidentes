import { pool } from '../config/db.js';

export default class IncidentesModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.titulo = data.titulo;
        this.descripcion = data.descripcion;
        this.categoria_id = data.categoria_id;
        this.prioridad = data.prioridad ?? 'MEDIA';
        this.estado = data.estado ?? 'ABIERTO';
        this.fecha_creacion = data.fecha_creacion ?? null;
        this.fecha_resolucion = data.fecha_resolucion ?? null;
        this.usuario_id = data.usuario_id;
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO incidente (titulo, descripcion, categoria_id, prioridad, estado, usuario_id) VALUES (?, ?, ?, ?, ?, ?)',
            [this.titulo, this.descripcion, this.categoria_id, this.prioridad, this.estado, this.usuario_id]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Incidente registrado exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id FROM incidente ORDER BY fecha_creacion DESC, id DESC'
        );
        return rows;
    }

    static async listar(filtros = {}) {
        const conditions = [];
        const values = [];
        const fields = {
            estado: 'estado',
            prioridad: 'prioridad',
            categoria_id: 'categoria_id',
            usuario_id: 'usuario_id',
        };
        for (const [key, column] of Object.entries(fields)) {
            if (filtros[key] !== undefined) {
                conditions.push(`${column} = ?`);
                values.push(filtros[key]);
            }
        }
        if (filtros.desde) {
            conditions.push('fecha_creacion >= ?');
            values.push(`${filtros.desde} 00:00:00`);
        }
        if (filtros.hasta) {
            conditions.push('fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
            values.push(`${filtros.hasta} 00:00:00`);
        }

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const page = Number(filtros.page || 1);
        const limit = Number(filtros.limit || 20);
        const offset = (page - 1) * limit;
        const [rows] = await pool.execute(
            `SELECT id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id
             FROM incidente ${where} ORDER BY fecha_creacion DESC, id DESC LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );
        return { data: rows, pagination: { page, limit } };
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id FROM incidente WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE incidente SET titulo = ?, descripcion = ?, categoria_id = ?, prioridad = ?, estado = ?, fecha_resolucion = ?, usuario_id = ? WHERE id = ?',
            [this.titulo, this.descripcion, this.categoria_id, this.prioridad, this.estado, this.fecha_resolucion, this.usuario_id, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Incidente actualizado exitosamente' : 'Incidente no encontrado',
        };
    }

    static async actualizarEstado(id, estado) {
        const [result] = await pool.execute(
            `UPDATE incidente
             SET estado = ?,
                 fecha_resolucion = CASE
                   WHEN ? IN ('RESUELTO', 'CERRADO') THEN COALESCE(fecha_resolucion, CURRENT_TIMESTAMP)
                   ELSE NULL
                 END
             WHERE id = ?`,
            [estado, estado, id]
        );
        if (result.affectedRows === 0) {
            const [rows] = await pool.execute('SELECT id FROM incidente WHERE id = ?', [id]);
            if (rows.length === 0) return null;
        }
        return this.obtenerPorId(id);
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM incidente WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Incidente eliminado exitosamente' : 'Incidente no encontrado',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            titulo: this.titulo,
            descripcion: this.descripcion,
            categoria_id: this.categoria_id,
            prioridad: this.prioridad,
            estado: this.estado,
            fecha_creacion: this.fecha_creacion,
            fecha_resolucion: this.fecha_resolucion,
            usuario_id: this.usuario_id,
        };
    }
}
