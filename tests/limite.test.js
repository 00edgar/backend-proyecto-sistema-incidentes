import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.RATE_LIMIT_MAX = '2';
const { iniciarServidor, simularBaseDatos } = await import('./ayuda.js');

let pedir;
let cerrar;

before(async () => {
  ({ pedir, cerrar } = await iniciarServidor());
});

after(async () => {
  await cerrar();
});

test('responde 429 al superar RATE_LIMIT_MAX', async () => {
  simularBaseDatos([[/FROM articulo_conocimiento/, []]]);
  assert.equal((await pedir('GET', '/api/v1/articulos')).status, 200);
  assert.equal((await pedir('GET', '/api/v1/articulos')).status, 200);
  const { status, cuerpo } = await pedir('GET', '/api/v1/articulos');
  assert.equal(status, 429);
  assert.match(cuerpo.error, /Demasiadas peticiones/);
});

test('el health check no consume la cuota', async () => {
  simularBaseDatos([[/SELECT 1/, [{ 1: 1 }]]]);
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await pedir('GET', '/api/v1/health')).status, 200);
  }
});
