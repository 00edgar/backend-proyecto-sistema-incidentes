export default class CategoriaCrearDTO {
  constructor(data) {
    this.data = {
      nombre: data.nombre,
      descripcion: data.descripcion ?? null,
    };
  }
}
