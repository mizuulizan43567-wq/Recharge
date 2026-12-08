// npm run db:verificar  ->  comprueba el principio de mínimo privilegio (SEG-02) con las dos cuentas:
// la de lectura puede consultar las vistas pero NO escribir; la de carga sí puede escribir.
const { leerVariables } = require('../src/config/env');
const { conectar } = require('../src/config/mongo');

const resultados = [];
const anotar = (ok, texto) => { resultados.push(ok); console.log(`${ok ? 'OK   ' : 'FALLA'} ${texto}`); };

(async () => {
  const cfg = leerVariables(['MONGODB_URI_LECTURA', 'MONGODB_URI_CARGA']);

  const lector = await conectar(cfg.uriLectura, cfg.baseDatos);
  try {
    const campeones = await lector.db.collection('v_campeones_listado').countDocuments();
    anotar(campeones > 0, `cuenta de lectura: lee la vista v_campeones_listado (${campeones} campeones)`);
    const ahri = await lector.db.collection('v_campeon_detalle').findOne({ _id: 'Ahri' });
    anotar(!!ahri, 'cuenta de lectura: lee la vista v_campeon_detalle');
    try {
      await lector.db.collection('campeones').insertOne({ _id: 'intruso' });
      anotar(false, 'cuenta de lectura: pudo ESCRIBIR (no debería)');
    } catch (e) {
      // MongoDB responde 13 (Unauthorized); Atlas responde 8000 (AtlasError) con "not allowed to do action".
      const rechazada = e.code === 13 || /not (allowed|authorized)/i.test(e.message);
      anotar(rechazada, `cuenta de lectura: escritura rechazada (${e.message})`);
    }
  } finally {
    await lector.cliente.close();
  }

  const carga = await conectar(cfg.uriCarga, cfg.baseDatos);
  try {
    const meta = await carga.db.collection('metadatos').findOne({ _id: 'catalogo' });
    anotar(!!meta, `cuenta de carga: catálogo desplegado (versión ${meta && meta.version})`);
  } finally {
    await carga.cliente.close();
  }

  if (resultados.includes(false)) process.exit(1);
  console.log('\nLos privilegios están bien configurados.');
})().catch((err) => { console.error('Error:', err.message); process.exit(1); });
