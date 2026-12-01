export default class IncidenteObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      titulo: data.titulo,
      descripcion: data.descripcion,
      categoria_id: data.categoria_id,
      prioridad: data.prioridad,
      estado: data.estado,
      fecha_creacion: data.fecha_creacion,
      fecha_resolucion: data.fecha_resolucion,
      usuario_id: data.usuario_id,
    };
  }
}
