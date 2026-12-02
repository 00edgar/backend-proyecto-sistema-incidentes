import test from 'node:test';
import assert from 'node:assert/strict';
import { leerLimitePeticiones, leerOrigenesCors, leerTrustProxy, validarEntorno } from '../src/config/entorno.js';

const entornoValido = {
  DB_HOST: 'localhost',
  DB_USER: 'root',
  DB_NAME: 'sistema_incidentes',
  API_KEY: '0123456789abcdef',
};

test('acepta una configuración completa', () => {
  assert.doesNotThrow(() => validarEntorno(entornoValido));
});

test('reúne todos los errores de configuración en un solo mensaje', () => {
  assert.throws(
    () => validarEntorno({ PORT: '70000', API_KEY: 'corta', TRUST_PROXY: 'true' }),
    (error) => {
      for (const texto of ['DB_HOST', 'DB_USER', 'DB_NAME', 'PORT', 'API_KEY', 'TRUST_PROXY']) {
        assert.match(error.message, new RegExp(texto));
      }
      return true;
    },
  );
});

test('TRUST_PROXY acepta vacío, números y listas de IP/subredes', () => {
  assert.equal(leerTrustProxy(''), false);
  assert.equal(leerTrustProxy(undefined), false);
  assert.equal(leerTrustProxy('1'), 1);
  assert.deepEqual(leerTrustProxy('10.0.0.0/8, 192.168.1.10'), ['10.0.0.0/8', '192.168.1.10']);
  assert.deepEqual(leerTrustProxy('::1'), ['::1']);
});

test('TRUST_PROXY rechaza true y valores que no son IP', () => {
  assert.throws(() => leerTrustProxy('true'));
  assert.throws(() => leerTrustProxy('loopback'));
  assert.throws(() => leerTrustProxy('10.0.0.0/33'));
});

test('RATE_LIMIT_MAX usa 100 por defecto y exige entero positivo', () => {
  assert.equal(leerLimitePeticiones(undefined), 100);
  assert.equal(leerLimitePeticiones('250'), 250);
  assert.throws(() => leerLimitePeticiones('0'));
  assert.throws(() => leerLimitePeticiones('abc'));
});

test('CORS_ORIGINS normaliza orígenes HTTP/HTTPS y elimina duplicados', () => {
  assert.deepEqual(leerOrigenesCors('http://localhost:5500/, https://frontend.example, http://localhost:5500'), [
    'http://localhost:5500',
    'https://frontend.example',
  ]);
  assert.deepEqual(leerOrigenesCors(''), []);
});

test('CORS_ORIGINS rechaza comodines, rutas y elementos vacíos', () => {
  for (const origenes of ['*', 'https://frontend.example/app', 'http://localhost:5500,']) {
    assert.throws(() => leerOrigenesCors(origenes), /CORS_ORIGINS/);
  }
});

test('describirError da un texto útil para AggregateError con mensaje vacío', async () => {
  const { describirError } = await import('../src/utils/errores.js');
  const agregado = new AggregateError(
    [
      Object.assign(new Error('connect ECONNREFUSED ::1:3306'), { code: 'ECONNREFUSED' }),
      Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:3306'), { code: 'ECONNREFUSED' }),
    ],
    '',
  );
  assert.equal(describirError(agregado), 'connect ECONNREFUSED ::1:3306; connect ECONNREFUSED 127.0.0.1:3306');
  assert.equal(describirError(Object.assign(new AggregateError([], ''), { code: 'ECONNREFUSED' })), 'ECONNREFUSED');
  assert.equal(describirError(new Error('falla')), 'falla');
});
