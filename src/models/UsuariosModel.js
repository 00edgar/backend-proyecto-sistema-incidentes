import { pool } from '../config/db.js';

export default class UsuariosModel {
  /** El correo no se expone: el frontend solo necesita el nombre y el área. */
  static async listar() {
    const [filas] = await pool.query('SELECT id, nombre, area FROM usuario ORDER BY nombre');
    return filas;
  }
}
