import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.CORS_ORIGINS = 'http://localhost:5500';
const { iniciarServidor } = await import('./ayuda.js');

let pedir;
let cerrar;

before(async () => {
  ({ pedir, cerrar } = await iniciarServidor());
});

after(async () => {
  await cerrar();
});

test('preflight permitido autoriza origen, métodos y encabezados usados por el frontend', async () => {
  const { status, encabezados } = await pedir('OPTIONS', '/api/v1/incidentes', {
    origen: 'http://localhost:5500',
    encabezadosAdicionales: {
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type,x-api-key',
    },
  });

  assert.equal(status, 204);
  assert.equal(encabezados.get('access-control-allow-origin'), 'http://localhost:5500');
  assert.match(encabezados.get('access-control-allow-methods'), /PATCH/);
  assert.equal(encabezados.get('access-control-allow-headers'), 'Content-Type, x-api-key');
});

test('rechaza orígenes no configurados', async () => {
  const { status, cuerpo, encabezados } = await pedir('GET', '/api/v1/no-existe', {
    origen: 'https://otro-sitio.example',
  });

  assert.equal(status, 403);
  assert.equal(cuerpo.error, 'El origen no está permitido.');
  assert.equal(encabezados.get('access-control-allow-origin'), null);
});

test('rechaza preflight con encabezados que no están autorizados', async () => {
  const { status } = await pedir('OPTIONS', '/api/v1/incidentes', {
    origen: 'http://localhost:5500',
    encabezadosAdicionales: {
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'authorization',
    },
  });

  assert.equal(status, 403);
});
