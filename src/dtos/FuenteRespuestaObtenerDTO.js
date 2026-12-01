export default class FuenteRespuestaObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      respuesta_id: data.respuesta_id,
      articulo_id: data.articulo_id,
      similitud: data.similitud,
    };
  }
}
