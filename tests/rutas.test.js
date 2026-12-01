import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { API_KEY, errorMysql, iniciarServidor, simularBaseDatos } from './ayuda.js';

const incidente = {
  id: 7,
  titulo: 'Falla de VPN',
  descripcion: 'Expira la conexión',
  categoria_id: 1,
  prioridad: 'ALTA',
  estado: 'ABIERTO',
  fecha_creacion: '2026-11-30T10:00:00.000Z',
  fecha_resolucion: null,
  usuario_id: 2,
};

let pedir;
let cerrar;

before(async () => {
  ({ pedir, cerrar } = await iniciarServidor());
});

after(async () => {
  await cerrar();
});

describe('health', () => {
  test('responde 200 cuando la base de datos contesta', async () => {
    simularBaseDatos([[/SELECT 1/, [{ 1: 1 }]]]);
    const { status, cuerpo } = await pedir('GET', '/api/v1/health');
    assert.equal(status, 200);
    assert.deepEqual(cuerpo, { estado: 'ok', baseDatos: 'ok' });
  });

  test('responde 503 cuando la base de datos no contesta', async () => {
    simularBaseDatos([[/SELECT 1/, new Error('ECONNREFUSED')]]);
    const { status } = await pedir('GET', '/api/v1/health');
    assert.equal(status, 503);
  });
});

describe('GET /api/v1/incidentes', () => {
  test('pagina con LIMIT/OFFSET literales y devuelve el total', async () => {
    const consultas = simularBaseDatos([
      [/COUNT\(\*\)/, [{ total: 12 }]],
      [/FROM incidente/, [incidente]],
    ]);
    const { status, cuerpo } = await pedir('GET', '/api/v1/incidentes?estado=ABIERTO&page=2&limit=5');

    assert.equal(status, 200);
    assert.deepEqual(cuerpo.pagination, { page: 2, limit: 5, total: 12, total_pages: 3 });
    assert.equal(cuerpo.data.length, 1);

    const listado = consultas.find(({ sql }) => /LIMIT/.test(sql));
    assert.match(listado.sql, /LIMIT 5 OFFSET 5/);
    assert.doesNotMatch(listado.sql, /LIMIT \?/, 'MySQL 8.0.22+ rechaza LIMIT como parámetro');
    assert.deepEqual(listado.params, ['ABIERTO']);
  });

  test('devuelve un detalle por cada filtro inválido', async () => {
    const { status, cuerpo } = await pedir('GET', '/api/v1/incidentes?estado=X&limit=500&desde=2026-02-30');
    assert.equal(status, 400);
    assert.equal(cuerpo.detalles.length, 3);
  });
});

describe('autenticación de escrituras', () => {
  test('rechaza POST sin x-api-key', async () => {
    const { status } = await pedir('POST', '/api/v1/incidentes', { cuerpo: {} });
    assert.equal(status, 401);
  });

  test('rechaza una x-api-key incorrecta', async () => {
    const { status } = await pedir('POST', '/api/v1/articulos', { cuerpo: {}, apiKey: 'otra-clave' });
    assert.equal(status, 401);
  });

  test('las lecturas no requieren clave', async () => {
    simularBaseDatos([[/FROM articulo_conocimiento/, []]]);
    const { status } = await pedir('GET', '/api/v1/articulos');
    assert.equal(status, 200);
  });
});

describe('POST /api/v1/incidentes', () => {
  test('crea el incidente con los textos recortados', async () => {
    const consultas = simularBaseDatos([
      [/INSERT INTO incidente/, { insertId: 7 }],
      [/FROM incidente WHERE id = \?/, [incidente]],
    ]);
    const { status, cuerpo } = await pedir('POST', '/api/v1/incidentes', {
      apiKey: API_KEY,
      cuerpo: { titulo: '  Falla de VPN  ', descripcion: ' Expira la conexión ', categoria_id: 1, usuario_id: 2 },
    });

    assert.equal(status, 201);
    assert.equal(cuerpo.data.id, 7);
    assert.deepEqual(consultas[0].params, ['Falla de VPN', 'Expira la conexión', 1, 'MEDIA', 'ABIERTO', 2]);
  });

  test('responde 400 en español si el JSON está mal formado', async () => {
    const { status, cuerpo } = await pedir('POST', '/api/v1/incidentes', { apiKey: API_KEY, crudo: '{titulo:' });
    assert.equal(status, 400);
    assert.equal(cuerpo.error, 'El cuerpo JSON no tiene un formato válido.');
  });

  test('responde 400 si la categoría o el usuario no existen', async () => {
    simularBaseDatos([[/INSERT INTO incidente/, errorMysql('ER_NO_REFERENCED_ROW_2')]]);
    const { status } = await pedir('POST', '/api/v1/incidentes', {
      apiKey: API_KEY,
      cuerpo: { titulo: 'A', descripcion: 'B', categoria_id: 99, usuario_id: 99 },
    });
    assert.equal(status, 400);
  });

  test('lista cada campo inválido por separado', async () => {
    const { status, cuerpo } = await pedir('POST', '/api/v1/incidentes', { apiKey: API_KEY, cuerpo: { titulo: '' } });
    assert.equal(status, 400);
    assert.equal(cuerpo.detalles.length, 4);
  });
});

describe('incidente por id', () => {
  test('responde 400 con un id no numérico', async () => {
    const { status } = await pedir('GET', '/api/v1/incidentes/abc');
    assert.equal(status, 400);
  });

  test('responde 404 si no existe', async () => {
    simularBaseDatos([[/FROM incidente WHERE id = \?/, []]]);
    const { status } = await pedir('GET', '/api/v1/incidentes/99');
    assert.equal(status, 404);
  });

  test('PATCH estado responde 404 si no existe', async () => {
    simularBaseDatos([
      [/UPDATE incidente/, { affectedRows: 0 }],
      [/SELECT id FROM incidente/, []],
    ]);
    const { status } = await pedir('PATCH', '/api/v1/incidentes/99/estado', {
      apiKey: API_KEY,
      cuerpo: { estado: 'RESUELTO' },
    });
    assert.equal(status, 404);
  });
});

describe('consultas IA', () => {
  test('agrupa el historial en consultas, respuestas y calificaciones', async () => {
    const fila = {
      consulta_id: 1,
      incidente_id: 7,
      pregunta: '¿Qué hago?',
      fecha_consulta: null,
      estado_consulta: 'RESPONDIDA',
      respuesta_id: 3,
      respuesta: 'Reinicia',
      fecha_respuesta: null,
      calificada_en: null,
    };
    simularBaseDatos([
      [/SELECT id FROM incidente/, [{ id: 7 }]],
      [
        /FROM consulta_ia c/,
        [
          { ...fila, calificacion_id: 10, puntuacion: 5, comentario: 'Útil' },
          { ...fila, calificacion_id: 11, puntuacion: 4, comentario: null },
          { ...fila, consulta_id: 2, respuesta_id: null, calificacion_id: null },
        ],
      ],
    ]);
    const { status, cuerpo } = await pedir('GET', '/api/v1/incidentes/7/consultas-ia');

    assert.equal(status, 200);
    assert.equal(cuerpo.data.length, 2);
    assert.equal(cuerpo.data[0].respuestas.length, 1);
    assert.equal(cuerpo.data[0].respuestas[0].calificaciones.length, 2);
    assert.deepEqual(cuerpo.data[1].respuestas, []);
  });

  test('calificar responde 404 si la respuesta no pertenece a la consulta', async () => {
    simularBaseDatos([[/INSERT INTO calificacion/, { affectedRows: 0 }]]);
    const { status } = await pedir('POST', '/api/v1/consultas-ia/1/calificaciones', {
      apiKey: API_KEY,
      cuerpo: { respuesta_id: 9, puntuacion: 5 },
    });
    assert.equal(status, 404);
  });
});

describe('artículos', () => {
  test('PATCH estado actualiza solo los campos enviados', async () => {
    const consultas = simularBaseDatos([
      [/UPDATE articulo_conocimiento/, { affectedRows: 1 }],
      [/FROM articulo_conocimiento WHERE id = \?/, [{ id: 3, verificado: 1 }]],
    ]);
    const { status } = await pedir('PATCH', '/api/v1/articulos/3/estado', {
      apiKey: API_KEY,
      cuerpo: { verificado: true },
    });
    assert.equal(status, 200);
    assert.match(consultas[0].sql, /SET verificado = \? WHERE id = \?/);
  });

  test('crear responde 409 si el registro ya existe', async () => {
    simularBaseDatos([[/INSERT INTO articulo_conocimiento/, errorMysql('ER_DUP_ENTRY')]]);
    const { status } = await pedir('POST', '/api/v1/articulos', {
      apiKey: API_KEY,
      cuerpo: { titulo: 'T', problema: 'P', sintomas: 'S', causa: 'C', solucion: 'S' },
    });
    assert.equal(status, 409);
  });
});

test('ruta desconocida responde 404', async () => {
  const { status } = await pedir('GET', '/api/v1/no-existe');
  assert.equal(status, 404);
});
