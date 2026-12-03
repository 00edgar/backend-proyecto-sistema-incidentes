import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { iniciarServidor, simularBaseDatos } from './ayuda.js';

let pedir;
let cerrar;

before(async () => {
  ({ pedir, cerrar } = await iniciarServidor());
});

after(async () => {
  await cerrar();
});

test('GET catálogos devuelve las columnas necesarias sin exponer correos de usuario', async () => {
  simularBaseDatos([
    [/SELECT id, nombre, descripcion FROM categoria/, [{ id: 1, nombre: 'Redes', descripcion: 'Conectividad' }]],
    [/SELECT id, nombre, area FROM usuario/, [{ id: 2, nombre: 'Ana', area: 'Soporte' }]],
  ]);

  const categorias = await pedir('GET', '/api/v1/categorias');
  const usuarios = await pedir('GET', '/api/v1/usuarios');

  assert.deepEqual(categorias.cuerpo.data, [{ id: 1, nombre: 'Redes', descripcion: 'Conectividad' }]);
  assert.deepEqual(usuarios.cuerpo.data, [{ id: 2, nombre: 'Ana', area: 'Soporte' }]);
  assert.equal('correo' in usuarios.cuerpo.data[0], false);
});

test('GET indicador aplica filtros validados como parámetros SQL', async () => {
  const consultas = simularBaseDatos([
    [/GROUP BY c\.id, c\.nombre/, [{ categoria_id: 1, categoria: 'Redes', total: '3' }]],
  ]);

  const { status, cuerpo } = await pedir(
    'GET',
    '/api/v1/indicadores/por-categoria?desde=2026-11-01&hasta=2026-11-30&categoria_id=1&prioridad=ALTA',
  );

  assert.equal(status, 200);
  assert.deepEqual(cuerpo.data, [{ categoria_id: 1, categoria: 'Redes', total: 3 }]);
  assert.deepEqual(consultas[0].params, ['2026-11-01 00:00:00', '2026-11-30 00:00:00', '1', 'ALTA']);
  assert.doesNotMatch(consultas[0].sql, /2026-11-01|ALTA/);
});

test('GET indicadores convierte conteos y mantiene tasa cero sin registros', async () => {
  simularBaseDatos([[/GROUP BY DATE_FORMAT/, [{ periodo: '2026-11', total: '4' }]]]);
  const porPeriodo = await pedir('GET', '/api/v1/indicadores/total-por-periodo');
  assert.deepEqual(porPeriodo.cuerpo.data, [{ periodo: '2026-11', total: 4 }]);

  simularBaseDatos([[/NULLIF\(COUNT\(\*\), 0\)/, [{ total: 0, resueltos: null, tasa_porcentaje: null }]]]);
  const tasa = await pedir('GET', '/api/v1/indicadores/tasa-resolucion');
  assert.deepEqual(tasa.cuerpo.data, { total: 0, resueltos: 0, tasa_porcentaje: 0 });
});

test('GET sirve tendencia, tiempo promedio, categoría más recurrente y prioridades', async () => {
  const casos = [
    {
      nombre: 'tendencia',
      sql: /GROUP BY DATE_FORMAT\(i\.fecha_creacion, '%Y-%m-%d'\)/,
      filas: [{ periodo: '2026-11-30', total: '2' }],
      esperado: [{ periodo: '2026-11-30', total: 2 }],
    },
    {
      nombre: 'tiempo-promedio',
      sql: /TIMESTAMPDIFF\(MINUTE/,
      filas: [{ total_resueltos: '2', horas_promedio: '3.5' }],
      esperado: { total_resueltos: 2, horas_promedio: 3.5 },
    },
    {
      nombre: 'categoria-mas-recurrente',
      sql: /LIMIT 1/,
      filas: [{ categoria_id: 1, categoria: 'Redes', total: '4' }],
      esperado: { categoria_id: 1, categoria: 'Redes', total: 4 },
    },
    {
      nombre: 'por-prioridad',
      sql: /FIELD\(i\.prioridad/,
      filas: [{ prioridad: 'ALTA', total: '3' }],
      esperado: [{ prioridad: 'ALTA', total: 3 }],
    },
  ];

  for (const caso of casos) {
    simularBaseDatos([[caso.sql, caso.filas]]);
    const { status, cuerpo } = await pedir('GET', `/api/v1/indicadores/${caso.nombre}`);
    assert.equal(status, 200, caso.nombre);
    assert.deepEqual(cuerpo.data, caso.esperado, caso.nombre);
  }
});

test('rechaza indicadores desconocidos y filtros no soportados', async () => {
  assert.equal((await pedir('GET', '/api/v1/indicadores/no-existe')).status, 404);
  const { status, cuerpo } = await pedir('GET', '/api/v1/indicadores/tendencia?page=2');
  assert.equal(status, 400);
  assert.match(cuerpo.detalles[0], /Filtros no permitidos/);
});

test('los indicadores por periodo agrupan por la misma expresión que seleccionan (ONLY_FULL_GROUP_BY)', async () => {
  const consultas = simularBaseDatos([[/FROM incidente i/, []]]);
  for (const nombre of ['total-por-periodo', 'tendencia']) {
    const { status } = await pedir('GET', `/api/v1/indicadores/${nombre}`);
    assert.equal(status, 200);
  }
  for (const { sql } of consultas) {
    const seleccion = /SELECT (DATE_FORMAT\([^)]*\)) AS periodo/.exec(sql)?.[1];
    assert.ok(seleccion, `sin periodo en: ${sql}`);
    assert.ok(sql.includes(`GROUP BY ${seleccion}`), `agrupa distinto de lo que selecciona: ${sql}`);
  }
});
