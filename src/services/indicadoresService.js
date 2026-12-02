import IndicadoresModel from '../models/IndicadoresModel.js';
import HttpError from '../utils/HttpError.js';

const OBTENER_INDICADOR = {
  'total-por-periodo': (filtros) => IndicadoresModel.totalPorPeriodo(filtros),
  'por-categoria': (filtros) => IndicadoresModel.porCategoria(filtros),
  tendencia: (filtros) => IndicadoresModel.tendencia(filtros),
  'tasa-resolucion': (filtros) => IndicadoresModel.tasaResolucion(filtros),
  'tiempo-promedio': (filtros) => IndicadoresModel.tiempoPromedio(filtros),
  'categoria-mas-recurrente': (filtros) => IndicadoresModel.categoriaMasRecurrente(filtros),
  'por-prioridad': (filtros) => IndicadoresModel.porPrioridad(filtros),
};

export async function obtenerIndicador(nombre, filtros) {
  const obtener = OBTENER_INDICADOR[nombre];
  if (!obtener) throw new HttpError(404, 'Indicador no encontrado.');
  return obtener(filtros);
}
