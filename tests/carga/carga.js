// Prueba de carga y estrés de la API de Recharge. Uso: MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm test
// Crea una base temporal con datos de prueba, levanta la API y mide 4 escenarios. Ver tests/plan-pruebas.md.
const S = require('node:path').resolve(__dirname, '../../server');
const URI = process.env.MONGODB_URI_PRUEBA;
if (!URI) { console.error('Defina MONGODB_URI_PRUEBA con un MongoDB local (nunca Atlas).'); process.exit(1); }
const { MongoClient } = require(S + '/node_modules/mongodb');
const { configurarBaseDeDatos } = require(S + '/db/configurar');
const { ejecutarCarga } = require(S + '/src/data/carga');
const { crearApp } = require(S + '/src/app');
const f = require(S + '/tests/fixtures/ddragon');
const autocannon = require('autocannon');
(async () => {
  const c = new MongoClient(URI); await c.connect();
  const db = c.db('recharge_carga'); await db.dropDatabase();
  await configurarBaseDeDatos(db);
  await ejecutarCarga({ fuente: f.crearFuente(), db, opciones: { locale: 'es_MX' } });
  const correr = async (limite, ruta, conns, dur) => {
    const s = crearApp({ db, origenFrontend: 'http://localhost:5173', limitePorMinuto: limite }).listen(0);
    await new Promise((r) => s.once('listening', r));
    const r = await autocannon({ url: `http://127.0.0.1:${s.address().port}${ruta}`, connections: conns, duration: dur });
    s.close();
    const codes = Object.fromEntries(Object.entries(r).filter(([k]) => /^\d xx$/.test(k)));
    console.log(JSON.stringify({ ruta, conns, limite, reqs: r.requests.total, rps: Math.round(r.requests.average), p50: r.latency.p50, p97_5: r.latency.p97_5, p99: r.latency.p99, max: r.latency.max, errores: r.errors, timeouts: r.timeouts, ...codes, non2xx: r.non2xx }));
  };
  await correr(1e9, '/campeones', 10, 10);
  await correr(1e9, '/campeones/Ahri', 10, 10);
  await correr(1e9, '/campeones', 100, 10); // estrés
  await correr(100, '/campeones', 10, 5);   // con el límite real de 100/min
  await db.dropDatabase(); await c.close();
})();
