export default class CalificacionObtenerDTO {
  constructor(data) {
    this.data = {
      id: data.id,
      respuesta_id: data.respuesta_id,
      puntuacion: data.puntuacion,
      comentario: data.comentario,
      creado_en: data.creado_en,
    };
  }
}
