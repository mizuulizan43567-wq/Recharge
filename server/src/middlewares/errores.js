// Manejo centralizado de errores: el detalle se registra en el servidor y el cliente recibe un mensaje genérico (SEG-08).
function rutaNoEncontrada(_req, res) {
  res.status(404).json({ error: 'Recurso no encontrado' });
}

// eslint-disable-next-line no-unused-vars
function manejarErrores(err, _req, res, _next) {
  console.error(`[${new Date().toISOString()}]`, err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { rutaNoEncontrada, manejarErrores };
