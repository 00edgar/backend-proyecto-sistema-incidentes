import { pool } from '../config/db.js';

export default class CategoriasModel {
  static async listar() {
    const [filas] = await pool.query('SELECT id, nombre, descripcion FROM categoria ORDER BY nombre');
    return filas;
  }
}
