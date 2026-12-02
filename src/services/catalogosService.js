import CategoriasModel from '../models/CategoriasModel.js';
import UsuariosModel from '../models/UsuariosModel.js';

export async function listarCategorias() {
  return CategoriasModel.listar();
}

export async function listarUsuarios() {
  return UsuariosModel.listar();
}
