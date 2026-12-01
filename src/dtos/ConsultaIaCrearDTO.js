export default class ConsultaIaCrearDTO {
  constructor(data) {
    this.data = {
      incidente_id: data.incidente_id,
      pregunta: data.pregunta,
      estado: data.estado ?? 'PENDIENTE',
    };
  }
}
