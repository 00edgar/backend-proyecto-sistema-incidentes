import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validarCalificacion,
  validarCambioEstadoIncidente,
  validarCrearIncidente,
  validarArticulo,
  validarFiltrosArticulo,
  validarFiltrosIncidente,
} from '../src/validators/validaciones.js';

test('incidente requiere campos y enums válidos', () => {
  assert.deepEqual(
    validarCrearIncidente({
      titulo: 'Falla de red',
      descripcion: 'No hay conexión.',
      categoria_id: 1,
      usuario_id: 2,
      prioridad: 'ALTA',
    }),
    [],
  );
  assert.ok(validarCrearIncidente({ titulo: '', estado: 'PENDIENTE' }).length > 0);
});

test('solo acepta estados definidos y filtros de fecha ordenados', () => {
  assert.deepEqual(validarCambioEstadoIncidente({ estado: 'RESUELTO' }), []);
  assert.ok(validarCambioEstadoIncidente({ estado: 'PENDIENTE' }).length > 0);
  assert.ok(validarFiltrosIncidente({ desde: '2026-11-02', hasta: '2026-11-01' }).length > 0);
  assert.ok(validarFiltrosIncidente({ desde: '2026-02-30' }).length > 0);
});

test('calificación valida el rango entero y el comentario', () => {
  assert.deepEqual(validarCalificacion({ respuesta_id: 3, puntuacion: 5, comentario: 'Útil' }), []);
  assert.ok(validarCalificacion({ respuesta_id: 3, puntuacion: 5.5 }).length > 0);
  assert.ok(validarCalificacion({ respuesta_id: 3, puntuacion: 6 }).length > 0);
});

test('artículos validan estado, verificación y campos requeridos', () => {
  assert.deepEqual(
    validarArticulo({
      titulo: 'VPN',
      problema: 'Falla al conectar',
      sintomas: 'Timeout',
      causa: 'Perfil vencido',
      solucion: 'Actualizar perfil',
      estado: 'ACTIVO',
      verificado: true,
    }),
    [],
  );
  assert.ok(validarArticulo({ titulo: 12 }).length > 0);
  assert.ok(validarFiltrosArticulo({ verificado: 'maybe' }).length > 0);
});

test('las fechas de filtro no pueden pasar de 9998-12-31', () => {
  assert.deepEqual(validarFiltrosIncidente({ hasta: '9998-12-31' }), []);
  assert.ok(validarFiltrosIncidente({ hasta: '9999-12-31' }).length > 0);
});
