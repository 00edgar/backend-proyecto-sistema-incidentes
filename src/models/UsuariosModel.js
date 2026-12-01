import { pool } from '../config/db.js';

export default class UsuariosModel {
    constructor(data) {
        this.id = data.id ?? null;
        this.nombre = data.nombre;
        this.correo = data.correo;
        this.area = data.area;
        this.creado_en = data.creado_en ?? null;
    }

    async guardar() {
        const [result] = await pool.execute(
            'INSERT INTO usuario (nombre, correo, area) VALUES (?, ?, ?)',
            [this.nombre, this.correo, this.area]
        );
        this.id = result.insertId;
        return { success: true, id: this.id, mensaje: 'Usuario registrado exitosamente' };
    }

    static async obtenerTodos() {
        const [rows] = await pool.query(
            'SELECT id, nombre, correo, area, creado_en FROM usuario ORDER BY nombre'
        );
        return rows;
    }

    static async obtenerPorId(id) {
        const [rows] = await pool.execute(
            'SELECT id, nombre, correo, area, creado_en FROM usuario WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    }

    async actualizar(id = this.id) {
        const [result] = await pool.execute(
            'UPDATE usuario SET nombre = ?, correo = ?, area = ? WHERE id = ?',
            [this.nombre, this.correo, this.area, id]
        );
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Usuario actualizado exitosamente' : 'Usuario no encontrado',
        };
    }

    static async eliminar(id) {
        const [result] = await pool.execute('DELETE FROM usuario WHERE id = ?', [id]);
        return {
            success: result.affectedRows > 0,
            mensaje: result.affectedRows ? 'Usuario eliminado exitosamente' : 'Usuario no encontrado',
        };
    }

    obtenerDatos() {
        return {
            id: this.id,
            nombre: this.nombre,
            correo: this.correo,
            area: this.area,
            creado_en: this.creado_en,
        };
    }
}
