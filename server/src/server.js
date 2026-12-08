// npm start  ->  inicia la API usando la cuenta de SOLO LECTURA (SEG-02).
const { leerVariables } = require('./config/env');
const { conectar } = require('./config/mongo');
const { crearApp } = require('./app');

(async () => {
  const cfg = leerVariables(['MONGODB_URI_LECTURA', 'FRONTEND_URL']);
  const { cliente, db } = await conectar(cfg.uriLectura, cfg.baseDatos);
  const servidor = crearApp({ db, origenFrontend: cfg.origenFrontend, proxiesConfiables: cfg.proxiesConfiables }).listen(cfg.puerto, () =>
    console.log(`API de Recharge escuchando en http://localhost:${cfg.puerto} (frontend permitido: ${cfg.origenFrontend})`));
  const cerrar = () => servidor.close(() => cliente.close().then(() => process.exit(0)));
  process.on('SIGINT', cerrar);
  process.on('SIGTERM', cerrar);
})().catch((err) => { console.error('No se pudo iniciar la API:', err.message); process.exit(1); });
