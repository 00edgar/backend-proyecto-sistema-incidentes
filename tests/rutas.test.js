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
    assert.deepEqual(consultas[0].params, ['Falla de VPN', 'Expira la conexión', 1, 'MEDIA', 'ABIERTO', 'ABIERTO', 2]);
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
});

test('ruta desconocida responde 404', async () => {
  const { status } = await pedir('GET', '/api/v1/no-existe');
  assert.equal(status, 404);
});

describe('todas las rutas de escritura exigen x-api-key', () => {
  const rutas = [
    ['POST', '/api/v1/incidentes'],
    ['PATCH', '/api/v1/incidentes/1/estado'],
    ['POST', '/api/v1/incidentes/1/consultas-ia'],
    ['POST', '/api/v1/articulos'],
    ['PUT', '/api/v1/articulos/1'],
    ['PATCH', '/api/v1/articulos/1/estado'],
    ['POST', '/api/v1/consultas-ia/1/calificaciones'],
  ];
  for (const [metodo, ruta] of rutas) {
    test(`${metodo} ${ruta} responde 401 sin clave`, async () => {
      const { status } = await pedir(metodo, ruta, { cuerpo: {} });
      assert.equal(status, 401);
    });
  }

  test('responde 503 si API_KEY no está configurada', async () => {
    const original = process.env.API_KEY;
    delete process.env.API_KEY;
    try {
      const { status } = await pedir('POST', '/api/v1/articulos', { cuerpo: {}, apiKey: 'cualquiera' });
      assert.equal(status, 503);
    } finally {
      process.env.API_KEY = original;
    }
  });
});

describe('reglas de negocio y límites', () => {
  test('crear un incidente RESUELTO asigna fecha_resolucion en el INSERT', async () => {
    const consultas = simularBaseDatos([
      [/INSERT INTO incidente/, { insertId: 8 }],
      [/FROM incidente WHERE id = \?/, [{ ...incidente, id: 8, estado: 'RESUELTO' }]],
    ]);
    const { status } = await pedir('POST', '/api/v1/incidentes', {
      apiKey: API_KEY,
      cuerpo: { titulo: 'A', descripcion: 'B', categoria_id: 1, usuario_id: 2, estado: 'RESUELTO' },
    });
    assert.equal(status, 201);
    assert.match(consultas[0].sql, /IF\(\? IN \('RESUELTO', 'CERRADO'\), CURRENT_TIMESTAMP, NULL\)/);
    assert.deepEqual(consultas[0].params.slice(4, 6), ['RESUELTO', 'RESUELTO']);
  });

  test('rechaza textos que no caben en una columna TEXT', async () => {
    const { status, cuerpo } = await pedir('POST', '/api/v1/incidentes/1/consultas-ia', {
      apiKey: API_KEY,
      cuerpo: { pregunta: 'ñ'.repeat(40000) },
    });
    assert.equal(status, 400);
    assert.match(cuerpo.detalles[0], /65535 bytes/);
  });

  test('ER_DATA_TOO_LONG se responde como 400', async () => {
    simularBaseDatos([[/INSERT INTO incidente/, errorMysql('ER_DATA_TOO_LONG')]]);
    const { status } = await pedir('POST', '/api/v1/incidentes', {
      apiKey: API_KEY,
      cuerpo: { titulo: 'A', descripcion: 'B', categoria_id: 1, usuario_id: 2 },
    });
    assert.equal(status, 400);
  });

  test('responde 413 si el cuerpo supera 1 MB', async () => {
    const { status } = await pedir('POST', '/api/v1/articulos', {
      apiKey: API_KEY,
      crudo: JSON.stringify({ titulo: 'x'.repeat(1024 * 1024 + 10) }),
    });
    assert.equal(status, 413);
  });
});

describe('artículos: éxito y validaciones', () => {
  const articulo = { titulo: 'VPN', problema: 'P', sintomas: 'S', causa: 'C', solucion: 'Sol' };

  test('POST crea el artículo y devuelve verificado como booleano', async () => {
    simularBaseDatos([
      [/INSERT INTO articulo_conocimiento/, { insertId: 4 }],
      [/FROM articulo_conocimiento WHERE id = \?/, [{ id: 4, ...articulo, estado: 'ACTIVO', verificado: 0 }]],
    ]);
    const { status, cuerpo } = await pedir('POST', '/api/v1/articulos', { apiKey: API_KEY, cuerpo: articulo });
    assert.equal(status, 201);
    assert.equal(cuerpo.data.verificado, false);
  });

  test('PUT reemplaza el artículo', async () => {
    const consultas = simularBaseDatos([
      [/UPDATE articulo_conocimiento/, { affectedRows: 1 }],
      [/FROM articulo_conocimiento WHERE id = \?/, [{ id: 4, ...articulo, estado: 'INACTIVO', verificado: 1 }]],
    ]);
    const { status, cuerpo } = await pedir('PUT', '/api/v1/articulos/4', {
      apiKey: API_KEY,
      cuerpo: { ...articulo, estado: 'INACTIVO', verificado: true },
    });
    assert.equal(status, 200);
    assert.equal(cuerpo.data.verificado, true);
    assert.deepEqual(consultas[0].params, ['VPN', 'P', 'S', 'C', 'Sol', 'INACTIVO', true, '4']);
  });

  test('PUT responde 404 si el artículo no existe', async () => {
    simularBaseDatos([
      [/UPDATE articulo_conocimiento/, { affectedRows: 0 }],
      [/SELECT id FROM articulo_conocimiento/, []],
    ]);
    const { status } = await pedir('PUT', '/api/v1/articulos/99', { apiKey: API_KEY, cuerpo: articulo });
    assert.equal(status, 404);
  });

  test('GET responde 404 si el artículo no existe', async () => {
    simularBaseDatos([[/FROM articulo_conocimiento WHERE id = \?/, []]]);
    const { status } = await pedir('GET', '/api/v1/articulos/99');
    assert.equal(status, 404);
  });

  test('PATCH estado rechaza propiedades distintas de estado y verificado', async () => {
    const { status, cuerpo } = await pedir('PATCH', '/api/v1/articulos/3/estado', {
      apiKey: API_KEY,
      cuerpo: { titulo: 'Nuevo', estado: 'ACTIVO' },
    });
    assert.equal(status, 400);
    assert.match(cuerpo.detalles[0], /sobran: titulo/);
  });
});

describe('consultas IA y calificaciones: éxito', () => {
  test('POST consulta registra la pregunta recortada', async () => {
    const consultas = simularBaseDatos([
      [/INSERT INTO consulta_ia/, { affectedRows: 1, insertId: 6 }],
      [/FROM consulta_ia WHERE id = \?/, [{ id: 6, incidente_id: 7, pregunta: '¿Qué hago?', estado: 'PENDIENTE' }]],
    ]);
    const { status, cuerpo } = await pedir('POST', '/api/v1/incidentes/7/consultas-ia', {
      apiKey: API_KEY,
      cuerpo: { pregunta: '  ¿Qué hago?  ' },
    });
    assert.equal(status, 201);
    assert.equal(cuerpo.data.estado, 'PENDIENTE');
    assert.deepEqual(consultas[0].params, ['¿Qué hago?', '7']);
  });

  test('POST consulta responde 404 si el incidente no existe', async () => {
    simularBaseDatos([[/INSERT INTO consulta_ia/, { affectedRows: 0 }]]);
    const { status } = await pedir('POST', '/api/v1/incidentes/99/consultas-ia', {
      apiKey: API_KEY,
      cuerpo: { pregunta: 'Hola' },
    });
    assert.equal(status, 404);
  });

  test('POST calificación guarda el comentario vacío como null', async () => {
    const consultas = simularBaseDatos([
      [/INSERT INTO calificacion/, { affectedRows: 1, insertId: 12 }],
      [/FROM calificacion WHERE id = \?/, [{ id: 12, respuesta_id: 3, puntuacion: 4, comentario: null }]],
    ]);
    const { status } = await pedir('POST', '/api/v1/consultas-ia/1/calificaciones', {
      apiKey: API_KEY,
      cuerpo: { respuesta_id: 3, puntuacion: 4, comentario: '   ' },
    });
    assert.equal(status, 201);
    assert.deepEqual(consultas[0].params, [4, null, 3, '1']);
  });
});

describe('catálogos', () => {
  test('GET /categorias devuelve las categorías ordenadas por nombre', async () => {
    const consultas = simularBaseDatos([[/FROM categoria/, [{ id: 1, nombre: 'Redes', descripcion: null }]]]);
    const { status, cuerpo } = await pedir('GET', '/api/v1/categorias');
    assert.equal(status, 200);
    assert.deepEqual(cuerpo.data, [{ id: 1, nombre: 'Redes', descripcion: null }]);
    assert.match(consultas[0].sql, /ORDER BY nombre/);
  });

  test('GET /usuarios no expone el correo', async () => {
    const consultas = simularBaseDatos([[/FROM usuario/, [{ id: 2, nombre: 'Ana', area: 'TI' }]]]);
    const { status, cuerpo } = await pedir('GET', '/api/v1/usuarios');
    assert.equal(status, 200);
    assert.deepEqual(cuerpo.data, [{ id: 2, nombre: 'Ana', area: 'TI' }]);
    assert.doesNotMatch(consultas[0].sql, /correo/);
  });
});
