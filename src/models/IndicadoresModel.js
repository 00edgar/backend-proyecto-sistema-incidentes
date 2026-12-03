import { pool } from '../config/db.js';

function construirWhere(filtros = {}) {
  const condiciones = [];
  const valores = [];

  if (filtros.desde) {
    condiciones.push('i.fecha_creacion >= ?');
    valores.push(`${filtros.desde} 00:00:00`);
  }
  if (filtros.hasta) {
    condiciones.push('i.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
    valores.push(`${filtros.hasta} 00:00:00`);
  }
  if (filtros.categoria_id) {
    condiciones.push('i.categoria_id = ?');
    valores.push(filtros.categoria_id);
  }
  if (filtros.prioridad) {
    condiciones.push('i.prioridad = ?');
    valores.push(filtros.prioridad);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    valores,
  };
}

const conConteoNumerico = (filas) => filas.map((fila) => ({ ...fila, total: Number(fila.total) }));

export default class IndicadoresModel {
  static async totalPorPeriodo(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT DATE_FORMAT(i.fecha_creacion, '%Y-%m') AS periodo, COUNT(*) AS total
       FROM incidente i ${where}
       GROUP BY DATE_FORMAT(i.fecha_creacion, '%Y-%m')
       ORDER BY periodo`,
      valores,
    );
    return conConteoNumerico(filas);
  }

  static async porCategoria(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT c.id AS categoria_id, c.nombre AS categoria, COUNT(*) AS total
       FROM incidente i
       JOIN categoria c ON c.id = i.categoria_id
       ${where}
       GROUP BY c.id, c.nombre
       ORDER BY total DESC, c.nombre`,
      valores,
    );
    return conConteoNumerico(filas);
  }

  static async tendencia(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT DATE_FORMAT(i.fecha_creacion, '%Y-%m-%d') AS periodo, COUNT(*) AS total
       FROM incidente i ${where}
       GROUP BY DATE_FORMAT(i.fecha_creacion, '%Y-%m-%d')
       ORDER BY periodo`,
      valores,
    );
    return conConteoNumerico(filas);
  }

  static async tasaResolucion(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN i.estado IN ('RESUELTO', 'CERRADO') THEN 1 ELSE 0 END) AS resueltos,
              ROUND(
                100 * SUM(CASE WHEN i.estado IN ('RESUELTO', 'CERRADO') THEN 1 ELSE 0 END)
                / NULLIF(COUNT(*), 0),
                2
              ) AS tasa_porcentaje
       FROM incidente i ${where}`,
      valores,
    );
    const fila = filas[0];
    return {
      total: Number(fila.total),
      resueltos: Number(fila.resueltos || 0),
      tasa_porcentaje: fila.tasa_porcentaje === null ? 0 : Number(fila.tasa_porcentaje),
    };
  }

  static async tiempoPromedio(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT COUNT(i.fecha_resolucion) AS total_resueltos,
              ROUND(AVG(TIMESTAMPDIFF(MINUTE, i.fecha_creacion, i.fecha_resolucion)) / 60, 2) AS horas_promedio
       FROM incidente i
       ${where ? `${where} AND` : 'WHERE'} i.fecha_resolucion IS NOT NULL`,
      valores,
    );
    return {
      total_resueltos: Number(filas[0].total_resueltos),
      horas_promedio: filas[0].horas_promedio === null ? null : Number(filas[0].horas_promedio),
    };
  }

  static async categoriaMasRecurrente(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT c.id AS categoria_id, c.nombre AS categoria, COUNT(*) AS total
       FROM incidente i
       JOIN categoria c ON c.id = i.categoria_id
       ${where}
       GROUP BY c.id, c.nombre
       ORDER BY total DESC, c.nombre
       LIMIT 1`,
      valores,
    );
    return filas[0] ? { ...filas[0], total: Number(filas[0].total) } : null;
  }

  static async porPrioridad(filtros) {
    const { where, valores } = construirWhere(filtros);
    const [filas] = await pool.execute(
      `SELECT i.prioridad, COUNT(*) AS total
       FROM incidente i ${where}
       GROUP BY i.prioridad
       ORDER BY FIELD(i.prioridad, 'CRITICA', 'ALTA', 'MEDIA', 'BAJA')`,
      valores,
    );
    return conConteoNumerico(filas);
  }
}
