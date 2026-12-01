export default class ArticuloConocimientoCrearDTO {
  constructor(data) {
    this.data = {
      titulo: data.titulo,
      problema: data.problema,
      sintomas: data.sintomas,
      causa: data.causa,
      solucion: data.solucion,
      estado: data.estado ?? 'ACTIVO',
    };
  }
}
