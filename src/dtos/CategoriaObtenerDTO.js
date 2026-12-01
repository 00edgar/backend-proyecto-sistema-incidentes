export default class CategoriaObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      nombre: data.nombre,
      descripcion: data.descripcion,
    };
  }
}
