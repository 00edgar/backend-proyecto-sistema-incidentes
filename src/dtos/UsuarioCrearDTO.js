export default class UsuarioCrearDTO {
  constructor(data) {
    this.data = {
      nombre: data.nombre,
      correo: data.correo,
      area: data.area,
    };
  }
}
