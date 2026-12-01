export default class UsuarioObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      nombre: data.nombre,
      correo: data.correo,
      area: data.area,
      creado_en: data.creado_en,
    };
  }
}
