// Ensambla la API. Recibe la base de datos por parámetro para poder probarla sin Atlas.
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { crearRepositorio } = require('./repositories/catalogo');
const { crearControladores } = require('./controllers/catalogo');
const { crearRutas } = require('./routes');
const { rutaNoEncontrada, manejarErrores } = require('./middlewares/errores');

function crearApp({ db, origenFrontend, limitePorMinuto = 100, proxiesConfiables = 0 }) {
  const app = express();
  // En la nube (Render) la API está detrás de un proxy: sin esto, todos los usuarios compartirían
  // la IP del proxy y el límite de peticiones se aplicaría a todos juntos.
  if (proxiesConfiables > 0) app.set('trust proxy', proxiesConfiables);
  app.use(helmet());                                                  // SEG-06: cabeceras de seguridad
  app.use(cors({ origin: origenFrontend, methods: ['GET'] }));        // SEG-05: solo el frontend, solo GET
  app.use(rateLimit({ windowMs: 60_000, limit: limitePorMinuto, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes, intenta en un minuto' } })); // SEG-07
  app.use(crearRutas(crearControladores(crearRepositorio(db))));
  app.use(rutaNoEncontrada);
  app.use(manejarErrores);                                            // SEG-08
  return app;
}

module.exports = { crearApp };
