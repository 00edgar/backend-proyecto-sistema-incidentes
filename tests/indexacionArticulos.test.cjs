const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const workflow = JSON.parse(readFileSync(
  path.join(projectRoot, 'n8n', 'IndexacionArticulos.json'),
  'utf8',
));

test('la consulta del workflow coincide con la tabla y fecha del esquema MySQL', () => {
  const node = workflow.nodes.find((item) => item.name === 'Consultar articulos');
  const query = node.parameters.query;

  assert.match(query, /\bFROM articulo_conocimiento\b/);
  assert.match(query, /\bfecha_creacion\b/);
  assert.doesNotMatch(query, /\barticulos_conocimiento\b|\bfecha\b/);
});

test('clasifica solo artículos activos verificados y usa fecha_creacion', () => {
  const node = workflow.nodes.find((item) => item.name === 'Clasificar articulos');
  const run = new Function('$input', '$', node.parameters.jsCode);
  const rows = [
    { id: 101, titulo: 'VPN', problema: 'Falla', sintomas: 'Timeout', causa: 'Perfil', solucion: 'Actualizar', fecha_creacion: '2026-12-01 10:00:00', estado: 'ACTIVO', verificado: 1 },
    { id: 102, titulo: 'Monitor', problema: 'Falla', sintomas: 'Parpadeo', causa: 'Cable', solucion: 'Revisar', fecha_creacion: '2026-12-01 10:00:00', estado: 'INACTIVO', verificado: 1 },
    { id: 103, titulo: 'Correo', problema: 'Falla', sintomas: 'No sincroniza', causa: 'Token', solucion: 'Renovar', fecha_creacion: '2026-12-01 10:00:00', estado: 'ACTIVO', verificado: 0 },
  ];
  const input = { all: () => rows.map((json) => ({ json })) };
  const getNode = () => ({
    first: () => ({ json: { modo: 'indexarSeleccionados', idsArticulos: [101, 102, 103, 999] } }),
  });

  const [{ json }] = run(input, getNode);

  assert.deepEqual(json.elegibles.map((articulo) => articulo.id), [101]);
  assert.deepEqual(json.idsADarDeBaja, [102, 103, 999]);
  assert.equal(json.elegibles[0].payload.fecha, '2026-12-01T10:00:00.000Z');
});
