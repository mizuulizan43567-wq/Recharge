// Pruebas de integración contra un MongoDB real. Se omiten si no se define MONGODB_URI_PRUEBA.
// Uso:  MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm run test:integracion
const test = require('node:test');
const assert = require('node:assert/strict');
const { MongoClient } = require('mongodb');
const { configurarBaseDeDatos } = require('../../db/configurar');
const { ejecutarCarga } = require('../../src/data/carga');
const f = require('../fixtures/ddragon');

const URI = process.env.MONGODB_URI_PRUEBA;
const opciones = { skip: !URI && 'defina MONGODB_URI_PRUEBA para ejecutar las pruebas de integración' };
let cliente, db;

test.before(async () => {
  if (!URI) return;
  cliente = new MongoClient(URI, { serverSelectionTimeoutMS: 5000 });
  await cliente.connect();
  db = cliente.db(`recharge_prueba_${Date.now()}`);
});
test.after(async () => {
  if (!cliente) return;
  await db.dropDatabase();
  await cliente.close();
});

const nombresColecciones = async () => (await db.listCollections().toArray()).map((c) => c.name);
const cargar = (version, extra = {}) => ejecutarCarga({ fuente: f.crearFuente(version), db, opciones: { locale: 'es_MX', ...extra } });

test('configura colecciones, índices y vistas, y se puede repetir sin errores', opciones, async () => {
  assert.equal((await configurarBaseDeDatos(db)).colecciones.campeones, 'creada');
  assert.equal((await configurarBaseDeDatos(db)).colecciones.campeones, 'actualizada');
  const nombres = await nombresColecciones();
  for (const n of ['campeones', 'items', 'runas', 'metadatos', 'v_campeones_listado', 'v_campeon_detalle', 'v_items_ability_haste', 'v_runas_ability_haste']) {
    assert.ok(nombres.includes(n), `falta ${n}`);
  }
  assert.ok((await db.collection('campeones').indexes()).some((i) => i.name === 'idx_campeones_nombre'));
});

test('la base de datos rechaza documentos que no cumplen el esquema', opciones, async () => {
  const valido = {
    _id: 'X', nombre: 'X', imagenUrl: 'https://x/x.png', version: '1',
    habilidades: ['Q', 'W', 'E', 'R'].map((c) => ({ codigo: c, nombre: c, nivelMaximo: 5, cooldownPorNivel: [1, 2, 3, 4, 5] })),
  };
  await db.collection('campeones').insertOne(valido);
  const rechazo = (e) => e.code === 121;   // 121 = DocumentValidationFailure
  await assert.rejects(db.collection('campeones').insertOne({ ...valido, _id: 'Y', habilidades: valido.habilidades.slice(0, 3) }), rechazo);
  await assert.rejects(db.collection('campeones').insertOne({ ...valido, _id: 'Z', habilidades: valido.habilidades.map((h) => ({ ...h, nivelMaximo: 9 })) }), rechazo);
  await assert.rejects(db.collection('items').insertOne({ _id: '1', nombre: 'i', imagenUrl: 'https://x', abilityHaste: 0, habilidadEspecifica: null, version: '1' }), rechazo);
  await db.collection('campeones').deleteMany({});
});

test('la carga completa despliega el catálogo y la base queda consistente', opciones, async () => {
  const r = await cargar();
  assert.deepEqual(r.totales, { campeones: 3, items: 2, runas: 2 });
  assert.equal(await db.collection('campeones').countDocuments(), 3);
  assert.equal(await db.collection('items').countDocuments(), 2);
  assert.equal(await db.collection('runas').countDocuments(), 2);
  assert.ok(!(await nombresColecciones()).includes('stg_campeones'), 'las colecciones temporales deben eliminarse');
  const meta = await db.collection('metadatos').findOne({ _id: 'catalogo' });
  assert.equal(meta.version, f.version);
  assert.deepEqual(meta.totales, { campeones: 3, items: 2, runas: 2 });
});

test('repetir la carga no duplica datos (idempotente)', opciones, async () => {
  await cargar();
  assert.equal(await db.collection('campeones').countDocuments(), 3);
  assert.equal(await db.collection('items').countDocuments(), 2);
});

test('una versión nueva reemplaza los datos y elimina los obsoletos', opciones, async () => {
  const r = await cargar('99.2.1');
  assert.equal(r.despliegue.campeones.documentos, 3);
  assert.equal(await db.collection('campeones').countDocuments({ version: '99.1.1' }), 0);
  assert.equal((await db.collection('metadatos').findOne({ _id: 'catalogo' })).version, '99.2.1');
});

test('vista v_campeones_listado: solo id, nombre e imagen, ordenado por nombre', opciones, async () => {
  const filas = await db.collection('v_campeones_listado').find().toArray();
  assert.deepEqual(filas.map((x) => x.nombre), ['Ahri', 'Garen', 'Lux']);
  assert.deepEqual(Object.keys(filas[0]).sort(), ['_id', 'imagenUrl', 'nombre']);
});

test('vista v_campeon_detalle: marca los cooldowns que no varían por nivel', opciones, async () => {
  const ahri = await db.collection('v_campeon_detalle').findOne({ _id: 'Ahri' });
  const h = Object.fromEntries(ahri.habilidades.map((x) => [x.codigo, x.cooldownUnico]));
  assert.deepEqual(h, { Q: true, W: false, E: true, R: false });
  assert.equal(await db.collection('v_campeon_detalle').findOne({ _id: 'NoExiste' }), null);
});

test('vistas de ítems y runas: solo Ability Haste y ordenadas', opciones, async () => {
  const items = await db.collection('v_items_ability_haste').find().toArray();
  assert.deepEqual(items.map((i) => i.nombre), ['Ítem Alfa', 'Ítem Zeta']);
  const runas = await db.collection('v_runas_ability_haste').find().toArray();
  assert.deepEqual(runas.map((r) => `${r.arbol}/${r.nombre}`), ['Dominación/Runa D', 'Precisión/Runa A']);
});

test('el modo de prueba (simulación) no escribe en la base de datos', opciones, async () => {
  await db.collection('campeones').deleteMany({});
  const r = await cargar('99.3.1', { simulacion: true });
  assert.equal(r.escrito, false);
  assert.equal(await db.collection('campeones').countDocuments(), 0);
});

test('agrega las runas extra, acepta el alcance basicas y avisa de overrides sin coincidencia', opciones, async () => {
  const overrides = {
    items: { 7777: { excluir: true } },
    runas: { 8101: { abilityHaste: 15, habilidadEspecifica: 'basicas' }, 1234: { abilityHaste: 5 } },
    runasExtra: [{ _id: '5007', nombre: 'Fragmento', arbol: 'Fragmentos', imagenUrl: 'https://x/f.png', abilityHaste: 8, habilidadEspecifica: null }],
  };
  const r = await cargar('99.4.1', { overrides });
  assert.equal(r.totales.runas, 3);
  assert.deepEqual(r.avisos.sort(), ['override de runa 1234: no existe en Data Dragon', 'override de ítem 7777: no existe en Data Dragon']);
  assert.equal((await db.collection('runas').findOne({ _id: '8101' })).habilidadEspecifica, 'basicas');
  assert.equal((await db.collection('runas').findOne({ _id: '5007' })).abilityHaste, 8);
});
