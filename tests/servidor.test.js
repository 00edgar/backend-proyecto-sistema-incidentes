import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { escuchar } from '../src/servidor.js';

const raiz = fileURLToPath(new URL('..', import.meta.url));

test('escuchar rechaza si el puerto está ocupado', async () => {
  // Ambos escuchan en la dirección comodín para que el choque ocurra en cualquier plataforma.
  const ocupado = createServer();
  await new Promise((resolve) => ocupado.listen(0, resolve));
  let servidor;
  try {
    await assert.rejects(
      escuchar(express(), ocupado.address().port).then((s) => {
        servidor = s;
      }),
      { code: 'EADDRINUSE' },
    );
  } finally {
    servidor?.close();
    ocupado.close();
  }
});

test('server.js termina con un mensaje claro si falta configuración', () => {
  // Variables vacías: dotenv no sobrescribe las que ya existen, así no influye un .env local.
  const env = { PATH: process.env.PATH, DB_HOST: '', DB_USER: '', DB_NAME: '', API_KEY: '' };
  const resultado = spawnSync(process.execPath, ['server.js'], { cwd: raiz, env, encoding: 'utf8', timeout: 10000 });

  assert.equal(resultado.status, 1);
  assert.match(resultado.stderr, /Configuración inválida/);
  assert.match(resultado.stderr, /API_KEY es obligatoria/);
  assert.doesNotMatch(resultado.stderr, /\n\s+at /, 'no debe mostrar el stack trace');
});
