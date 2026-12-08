// npm run db:setup  ->  crea colecciones con validación, índices y vistas en la base de datos.
const { leerVariables } = require('../src/config/env');
const { conectar } = require('../src/config/mongo');
const { configurarBaseDeDatos } = require('../db/configurar');

(async () => {
  const cfg = leerVariables(['MONGODB_URI_CARGA']);
  const { cliente, db } = await conectar(cfg.uriCarga, cfg.baseDatos);
  try {
    const informe = await configurarBaseDeDatos(db);
    console.log(`Base de datos "${cfg.baseDatos}" configurada.`);
    console.log('Colecciones:', informe.colecciones);
    console.log('Índices:', informe.indices.join(', '));
    console.log('Vistas:', informe.vistas.join(', '));
  } finally {
    await cliente.close();
  }
})().catch((err) => { console.error('Error:', err.message); process.exit(1); });
