export default class ConsultaIaObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      incidente_id: data.incidente_id,
      pregunta: data.pregunta,
      fecha_consulta: data.fecha_consulta,
      estado: data.estado,
    };
  }
}
