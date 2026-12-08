// Capa de rutas: solo métodos GET (la API es de solo lectura).
const { Router } = require('express');
const { validarId } = require('../middlewares/validarId');

function crearRutas(c) {
  const r = Router();
  r.get('/campeones', c.listarCampeones);
  r.get('/campeones/:id', validarId, c.obtenerCampeon);
  r.get('/items', c.listarItems);
  r.get('/runas', c.listarRunas);
  return r;
}

module.exports = { crearRutas };
