// db por parámetro para poder testear con un Mongo local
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
  // en Render hay un proxy adelante: sin esto todos comparten la IP del proxy en el rate limit
  if (proxiesConfiables > 0) app.set('trust proxy', proxiesConfiables);
  app.use(helmet());                                                  // SEG-06
  app.use(cors({ origin: origenFrontend, methods: ['GET'] }));        // SEG-05
  app.use(rateLimit({ windowMs: 60_000, limit: limitePorMinuto, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes, intenta en un minuto' } })); // SEG-07
  app.use(crearRutas(crearControladores(crearRepositorio(db))));
  app.use(rutaNoEncontrada);
  app.use(manejarErrores);                                            // SEG-08
  return app;
}

module.exports = { crearApp };
