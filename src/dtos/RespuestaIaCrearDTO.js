export default class RespuestaIaCrearDTO {
  constructor(data) {
    this.data = {
      consulta_id: data.consulta_id,
      respuesta: data.respuesta,
    };
  }
}
