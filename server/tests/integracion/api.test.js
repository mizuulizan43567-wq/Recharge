// Pruebas de la API (HU-017 y casos CP-07 a CP-10 de la estrategia de pruebas), contra un MongoDB real.
// Uso:  MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm run test:integracion
const test = require('node:test');
const assert = require('node:assert/strict');
const { MongoClient } = require('mongodb');
const { configurarBaseDeDatos } = require('../../db/configurar');
const { ejecutarCarga } = require('../../src/data/carga');
const { crearApp } = require('../../src/app');
const f = require('../fixtures/ddragon');

const URI = process.env.MONGODB_URI_PRUEBA;
const opciones = { skip: !URI && 'defina MONGODB_URI_PRUEBA para ejecutar las pruebas de integración' };
const FRONTEND = 'http://localhost:5173';
let cliente, db, servidor, base;

async function iniciar(app) {
  const s = app.listen(0);
  await new Promise((r) => s.once('listening', r));
  return { s, url: `http://127.0.0.1:${s.address().port}` };
}

test.before(async () => {
  if (!URI) return;
  cliente = new MongoClient(URI, { serverSelectionTimeoutMS: 5000 });
  await cliente.connect();
  db = cliente.db(`recharge_api_${Date.now()}`);
  await configurarBaseDeDatos(db);
  await ejecutarCarga({ fuente: f.crearFuente(), db, opciones: { locale: 'es_MX' } });
  ({ s: servidor, url: base } = await iniciar(crearApp({ db, origenFrontend: FRONTEND })));
});
test.after(async () => {
  if (!cliente) return;
  servidor.close();
  await db.dropDatabase();
  await cliente.close();
});

test('GET /campeones: 200, ordenado y solo id, nombre e imagen (CA-017.1)', opciones, async () => {
  const r = await fetch(`${base}/campeones`);
  assert.equal(r.status, 200);
  const datos = await r.json();
  assert.deepEqual(datos.map((c) => c.nombre), ['Ahri', 'Garen', 'Lux']);
  assert.deepEqual(Object.keys(datos[0]).sort(), ['id', 'imagenUrl', 'nombre']);
});

test('GET /campeones/:id: detalle con 4 habilidades y cooldownUnico', opciones, async () => {
  const r = await fetch(`${base}/campeones/Ahri`);
  assert.equal(r.status, 200);
  const c = await r.json();
  assert.equal(c.id, 'Ahri');
  assert.deepEqual(c.habilidades.map((h) => [h.codigo, h.cooldownUnico]), [['Q', true], ['W', false], ['E', true], ['R', false]]);
});

test('GET /items y /runas: solo los que otorgan Ability Haste', opciones, async () => {
  assert.deepEqual((await (await fetch(`${base}/items`)).json()).map((i) => i.nombre), ['Ítem Alfa', 'Ítem Zeta']);
  assert.equal((await (await fetch(`${base}/runas`)).json()).length, 2);
});

test('identificador inválido: 400 con mensaje genérico (CP-07, CA-017.3)', opciones, async () => {
  for (const id of ['ab$c', 'a.b', encodeURIComponent('{"$ne":1}'), 'x'.repeat(41)]) {
    const r = await fetch(`${base}/campeones/${id}`);
    assert.equal(r.status, 400, id);
    assert.deepEqual(await r.json(), { error: 'Identificador inválido' });
  }
});

test('identificador válido inexistente: 404 (CP-08, CA-017.4)', opciones, async () => {
  assert.equal((await fetch(`${base}/campeones/IdQueNoExiste`)).status, 404);
});

test('métodos de escritura no existen y no modifican datos (CP-09, CA-017.5)', opciones, async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
    const r = await fetch(`${base}/campeones`, { method, headers: { 'content-type': 'application/json' }, body: '{"_id":"x"}' });
    assert.equal(r.status, 404, method);
  }
  assert.equal(await db.collection('campeones').countDocuments(), 3);
});

test('operadores NoSQL en la consulta se ignoran (CP-10)', opciones, async () => {
  const r = await fetch(`${base}/campeones?_id[$ne]=x&nombre[$gt]=`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).length, 3);
});

test('CORS: permite solo el origen del frontend (CA-017.6)', opciones, async () => {
  const ok = await fetch(`${base}/campeones`, { headers: { Origin: FRONTEND } });
  assert.equal(ok.headers.get('access-control-allow-origin'), FRONTEND);
  const otro = await fetch(`${base}/campeones`, { headers: { Origin: 'https://sitio-malicioso.com' } });
  assert.notEqual(otro.headers.get('access-control-allow-origin'), 'https://sitio-malicioso.com');
});

test('cabeceras de seguridad y sin x-powered-by (SEG-06)', opciones, async () => {
  const r = await fetch(`${base}/campeones`);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(r.headers.get('content-security-policy'));
  assert.equal(r.headers.get('x-powered-by'), null);
});

test('límite de peticiones: responde 429 al superarlo (SEG-07)', opciones, async () => {
  const { s, url } = await iniciar(crearApp({ db, origenFrontend: FRONTEND, limitePorMinuto: 3 }));
  try {
    const estados = [];
    for (let i = 0; i < 4; i++) estados.push((await fetch(`${url}/items`)).status);
    assert.deepEqual(estados, [200, 200, 200, 429]);
  } finally { s.close(); }
});

test('detrás de un proxy (Render), el límite se aplica por usuario y no a todos juntos (SEG-07)', opciones, async () => {
  const { s, url } = await iniciar(crearApp({ db, origenFrontend: FRONTEND, limitePorMinuto: 2, proxiesConfiables: 1 }));
  try {
    const pedir = (ip) => fetch(`${url}/items`, { headers: { 'X-Forwarded-For': ip } }).then((r) => r.status);
    const usuarioA = [await pedir('203.0.113.1'), await pedir('203.0.113.1'), await pedir('203.0.113.1')];
    assert.deepEqual(usuarioA, [200, 200, 429]);
    assert.equal(await pedir('203.0.113.2'), 200);
  } finally { s.close(); }
});

test('error de base de datos: 500 genérico sin detalles internos (CA-017.2, SEG-08)', opciones, async () => {
  const dbRota = { collection: () => ({ find: () => ({ toArray: async () => { throw new Error('conexión perdida a cluster0 user=admin'); } }) }) };
  const errorOriginal = console.error;
  console.error = () => {};
  const { s, url } = await iniciar(crearApp({ db: dbRota, origenFrontend: FRONTEND }));
  try {
    const r = await fetch(`${url}/campeones`);
    assert.equal(r.status, 500);
    const cuerpo = await r.text();
    assert.equal(cuerpo, '{"error":"Error interno del servidor"}');
  } finally { s.close(); console.error = errorOriginal; }
});
