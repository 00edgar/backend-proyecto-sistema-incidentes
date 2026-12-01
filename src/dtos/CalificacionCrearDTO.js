export default class CalificacionCrearDTO {
  constructor(data) {
    this.data = {
      respuesta_id: data.respuesta_id,
      puntuacion: data.puntuacion,
      comentario: data.comentario ?? null,
    };
  }
}
