export default class IncidenteCrearDTO {
  constructor(data) {
    this.data = {
      titulo: data.titulo,
      descripcion: data.descripcion,
      categoria_id: data.categoria_id,
      prioridad: data.prioridad ?? 'MEDIA',
      estado: data.estado ?? 'ABIERTO',
      usuario_id: data.usuario_id,
    };
  }
}
