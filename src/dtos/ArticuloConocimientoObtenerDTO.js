export default class ArticuloConocimientoObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      titulo: data.titulo,
      problema: data.problema,
      sintomas: data.sintomas,
      causa: data.causa,
      solucion: data.solucion,
      fecha_creacion: data.fecha_creacion,
      estado: data.estado,
    };
  }
}
