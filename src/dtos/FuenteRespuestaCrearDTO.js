export default class FuenteRespuestaCrearDTO {
  constructor(data) {
    this.data = {
      respuesta_id: data.respuesta_id,
      articulo_id: data.articulo_id,
      similitud: data.similitud,
    };
  }
}
