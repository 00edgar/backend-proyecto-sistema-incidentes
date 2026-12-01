export default class RespuestaIaObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      consulta_id: data.consulta_id,
      respuesta: data.respuesta,
      fecha_respuesta: data.fecha_respuesta,
    };
  }
}
