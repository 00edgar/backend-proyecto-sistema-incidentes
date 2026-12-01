import test from 'node:test';
import assert from 'node:assert/strict';
import './ayuda.js';

const { pool } = await import('../src/config/db.js');

test('cada conexión nueva del pool fija la zona horaria en UTC', () => {
  const ejecutadas = [];
  pool.emit('connection', { query: (sql) => ejecutadas.push(sql) });
  assert.deepEqual(ejecutadas, ["SET time_zone = '+00:00'"]);
});

test.after(() => pool.end());
